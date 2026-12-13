"use client";

import { useParams, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { getConsentText } from "@/lib/api/clients";
import { RecordForm } from "../../_components/records/record-form";
import {
	RecordPageError,
	RecordPageLoading,
} from "../../_components/records/record-page";
import { useClientAdapter } from "./client-adapter";
import { type Consent, useConsentField } from "./consent-field";

type Load =
	| { status: "loading" }
	| { status: "error" }
	| { status: "ready"; consent: Consent };

// /clients/new?form=<id>: the fill-in page of a new client (SPEC-0004 §4.3).
// Without `form` there is nothing to fill in: back to the list.
export function NewClientPage() {
	const formId = useSearchParams().get("form");
	const { tenant } = useParams<{ tenant: string }>();
	const router = useRouter();
	const t = useTranslations("clients");
	const list = `/orgs/${tenant}/clients`;
	const [load, setLoad] = useState<Load>({ status: "loading" });
	const [attempt, setAttempt] = useState(0);

	useEffect(() => {
		if (!formId) router.replace(list);
	}, [formId, router, list]);

	// biome-ignore lint/correctness/useExhaustiveDependencies: `attempt` re-runs the load on retry
	useEffect(() => {
		let live = true;
		setLoad({ status: "loading" });
		void getConsentText().then((result) => {
			if (!live) return;
			setLoad(
				result.ok
					? {
							status: "ready",
							consent: { text: result.text, version: result.version },
						}
					: { status: "error" },
			);
		});
		return () => {
			live = false;
		};
	}, [attempt]);

	const retry = useCallback(() => setAttempt((n) => n + 1), []);

	if (!formId) return null;

	const page = { entity: "clients", back: list };

	if (load.status === "loading") {
		return <RecordPageLoading {...page} label={t("form.loading")} />;
	}

	if (load.status === "error") {
		return (
			<RecordPageError
				{...page}
				message={t("form.loadError")}
				onRetry={retry}
			/>
		);
	}

	return <NewClientForm formId={formId} consent={load.consent} />;
}

function NewClientForm({
	formId,
	consent,
}: Readonly<{ formId: string; consent: Consent }>) {
	const { extraFields, onConsentOutdated } = useConsentField(consent);
	const adapter = useClientAdapter({ onConsentOutdated });

	return (
		<RecordForm
			adapter={adapter}
			mode="create"
			formId={formId}
			extraFields={extraFields}
		/>
	);
}
