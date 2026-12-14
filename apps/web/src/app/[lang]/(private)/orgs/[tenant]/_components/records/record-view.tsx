"use client";

import type { Field } from "@planici/schemas";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import {
	type ReactNode,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";
import { Alert } from "@/components/ui/feedback/alert";
import { getFormVersion } from "@/lib/api/forms";
import { FieldViewRow, FieldViewRows } from "./field-rows/field-row";
import { useFormatFieldValue } from "./format-value";
import { ProtectedValue } from "./protected-value";
import type { RecordAdapter, RecordData } from "./record-adapter";
import { RecordHeading } from "./record-header";
import {
	RecordPage,
	RecordPageError,
	RecordPageLoading,
	RecordPageMessage,
} from "./record-page";
import { RecordTags } from "./record-tags";

type State =
	| { status: "loading" }
	| { status: "error" }
	| { status: "notFound" }
	| { status: "ready"; record: RecordData; fields: Field[] };

// Details page of a record (SPEC-0003 §4.2, SPEC-0017): its name in the header,
// then the fields of its linked version, not the latest, with protected values
// masked (R9).
export function RecordView({
	adapter,
	recordId,
	// the header's actions; `reload` reads the record again without the loading state
	actions,
}: Readonly<{
	adapter: RecordAdapter;
	recordId: string;
	actions?: (record: RecordData, reload: () => void) => ReactNode;
}>) {
	const t = useTranslations(adapter.entity);
	const { tenant } = useParams<{ tenant: string }>();
	const formatValue = useFormatFieldValue(adapter.entity);
	const [state, setState] = useState<State>({ status: "loading" });
	const [attempt, setAttempt] = useState(0);
	const latest = useRef(adapter);
	latest.current = adapter;
	const quiet = useRef(false);

	// biome-ignore lint/correctness/useExhaustiveDependencies: `attempt` re-runs the load on retry
	useEffect(() => {
		let live = true;
		if (!quiet.current) setState({ status: "loading" });
		quiet.current = false;

		void (async () => {
			const read = await latest.current.read(recordId);
			if (!live) return;
			if (!read.ok) {
				setState({
					status: /\.not-found$/.test(read.error) ? "notFound" : "error",
				});
				return;
			}
			const version = await getFormVersion(
				read.record.form.id,
				read.record.form.version,
			);
			if (!live) return;
			setState(
				version.ok
					? {
							status: "ready",
							record: read.record,
							fields: version.version.fields,
						}
					: { status: "error" },
			);
		})();

		return () => {
			live = false;
		};
	}, [recordId, attempt]);

	const retry = useCallback(() => setAttempt((n) => n + 1), []);
	const reload = useCallback(() => {
		quiet.current = true;
		setAttempt((n) => n + 1);
	}, []);

	const page = { entity: adapter.entity, back: adapter.listHref };

	if (state.status === "loading") {
		return <RecordPageLoading {...page} label={t("view.loading")} />;
	}

	if (state.status === "error") {
		return (
			<RecordPageError
				{...page}
				message={t("view.loadError")}
				onRetry={retry}
			/>
		);
	}

	if (state.status === "notFound") {
		return (
			<RecordPageMessage {...page}>{t("view.notFound")}</RecordPageMessage>
		);
	}

	const { record, fields } = state;
	const missing = new Set(record.missingRequired);
	const empty = t("view.empty");
	const name = typeof record.name === "string" ? record.name : "";

	// the text of a field's value, "" when there is none (a yes_no always has one)
	const textOf = (field: Field): string => {
		if (field.systemKey !== null) {
			const config = adapter.systemFields[field.systemKey];
			const raw = config ? record[config.attribute] : undefined;
			if (raw === null || raw === undefined || raw === "") return "";
			return config ? config.format(raw) : String(raw);
		}
		const value = record.values[field.id];
		if (field.type === "yes_no") return formatValue(field, value === true);
		return formatValue(field, value);
	};

	return (
		<RecordPage
			{...page}
			title={<RecordHeading>{name}</RecordHeading>}
			tags={
				<RecordTags
					entity={adapter.entity}
					template={record.form.name}
					templateHref={`/orgs/${tenant}/forms/${record.form.id}`}
					version={record.form.version}
					inactive={record.status === "inactive"}
				/>
			}
			actions={actions?.(record, reload)}
		>
			{record.form.version < record.form.latestVersion && (
				<Alert tone="info">{t("view.olderVersion")}</Alert>
			)}

			<FieldViewRows>
				{fields
					.filter((field) => field.systemKey !== adapter.titleField)
					.map((field) => {
						const text = textOf(field);
						return (
							<FieldViewRow
								key={field.id}
								type={field.type}
								label={field.label}
							>
								{field.sensitive && text !== "" ? (
									<ProtectedValue
										entity={adapter.entity}
										label={field.label}
										value={text}
									/>
								) : (
									<span className="min-w-0">{text === "" ? empty : text}</span>
								)}
								{missing.has(field.id) && (
									<span className="rounded-sm bg-background-status-warning-subtler px-2 text-text-status-warning-bolder">
										{t("view.missingRequired")}
									</span>
								)}
							</FieldViewRow>
						);
					})}
			</FieldViewRows>
		</RecordPage>
	);
}
