"use client";

import { ADDRESS_PARTS, type AddressPart, type Field } from "@planici/schemas";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/actions/button";
import { Alert } from "@/components/ui/feedback/alert";
import { LeaveDialog } from "../../forms/_components/leave-dialog";
import { FieldInputRow } from "./field-rows/field-input-row";
import { FieldRow, FieldRows } from "./field-rows/field-row";
import type { RecordAdapter } from "./record-adapter";
import { RecordFormActions } from "./record-header-actions";
import {
	RecordPage,
	RecordPageError,
	RecordPageLoading,
	RecordPageMessage,
} from "./record-page";
import { RecordTags } from "./record-tags";
import { RecordTitleInput } from "./record-title-input";
import { type RecordFormProps, useRecordForm } from "./use-record-form";

// Fill-in page of a new record and edit page of an existing one (SPEC-0003
// §4.1, §4.3; the name as the heading input, SPEC-0007; the page, SPEC-0017).
// The entity's route mounts it with its own adapter.
export function RecordForm(props: Readonly<RecordFormProps>) {
	const { adapter, extraFields } = props;
	const t = useTranslations(adapter.entity);
	const form = useRecordForm(props);
	const { load } = form;
	// a link: the leave guard asks first when something changed
	const page = { entity: adapter.entity, back: form.leaveHref };

	if (load.status === "loading") {
		return <RecordPageLoading {...page} label={t("form.loading")} />;
	}

	if (load.status === "error") {
		return (
			<RecordPageError
				{...page}
				message={t("form.loadError")}
				onRetry={form.retry}
			/>
		);
	}

	if (load.status === "unavailable" || load.status === "notFound") {
		return (
			<RecordPageMessage {...page}>
				{t(load.status === "notFound" ? "form.notFound" : "form.unavailable")}
			</RecordPageMessage>
		);
	}

	const { guard, saving } = form;

	// the record's name is the page heading input (SPEC-0007 R1, R2)
	const titleConfig = adapter.systemFields[adapter.titleField];
	const titleField = titleConfig
		? load.fields.find((field) => field.systemKey === adapter.titleField)
		: undefined;
	const title =
		titleConfig && titleField
			? { config: titleConfig, field: titleField }
			: undefined;
	const typed = title ? form.draft.system[title.config.attribute] : undefined;
	const typedTitle = typeof typed === "string" ? typed.trim() : "";
	// create: the typed name, or the new-record title; edit: the stored name (R5)
	const heading =
		props.mode === "edit" && load.storedTitle
			? load.storedTitle
			: typedTitle || t("form.newTitle");
	const listed = title
		? load.fields.filter((field) => field.id !== title.field.id)
		: load.fields;

	return (
		<form
			noValidate
			className="w-full"
			onSubmit={(event) => {
				event.preventDefault();
				void form.submit();
			}}
		>
			<RecordPage
				{...page}
				title={
					<>
						{/* the heading input is the visible title; this keeps one for assistive tech */}
						<h1 className="sr-only">{heading}</h1>
						{title && (
							<RecordTitleInput
								id={form.systemId(title.config.attribute)}
								label={title.field.label}
								value={form.draft.system[title.config.attribute]}
								onChange={(value) =>
									form.setSystem(title.config.attribute, value)
								}
								error={form.error(`system.${title.config.attribute}`)}
								help={title.field.helpText ?? undefined}
								disabled={saving}
							/>
						)}
					</>
				}
				tags={
					<RecordTags
						entity={adapter.entity}
						template={load.template.name}
						version={props.mode === "edit" ? load.template.version : undefined}
						inactive={load.inactive}
					/>
				}
				unsaved={form.unsaved}
				actions={
					<RecordFormActions
						entity={adapter.entity}
						saving={saving}
						onCancel={form.cancel}
					/>
				}
			>
				{form.summaryCount > 0 && (
					<Alert>{t("form.errorSummary", { count: form.summaryCount })}</Alert>
				)}
				{form.banner === "formChanged" && (
					<Alert tone="info">{t("form.formChanged")}</Alert>
				)}
				{form.banner === "saveError" && <Alert>{t("form.saveError")}</Alert>}
				{form.banner === "revisionConflict" && (
					<div className="flex flex-wrap items-center gap-3">
						<div className="min-w-0 flex-1">
							<Alert>{t("form.revisionConflict")}</Alert>
						</div>
						<Button
							variant="subtle"
							text={t("form.reload")}
							className="w-auto"
							onPress={() => void form.reload()}
						/>
					</div>
				)}

				<p className="px-2 font-body-sm text-text-secondary">
					{t("form.requiredNote")}
				</p>

				<FieldRows>
					{listed.map((field) => (
						<RecordField
							key={field.id}
							field={field}
							form={form}
							adapter={adapter}
						/>
					))}
				</FieldRows>

				{extraFields?.render({
					values: form.draft.extra,
					onChange: form.setExtra,
					error: (name) => form.error(`extra.${name}`),
					idFor: form.extraId,
					disabled: saving,
				})}
			</RecordPage>

			<LeaveDialog
				guard={guard}
				discardKey={`${adapter.entity}.form.discardConfirm`}
			/>
		</form>
	);
}

function RecordField({
	field,
	form,
	adapter,
}: Readonly<{
	field: Field;
	form: ReturnType<typeof useRecordForm>;
	adapter: RecordAdapter;
}>) {
	const { saving } = form;

	if (field.systemKey !== null) {
		const config = adapter.systemFields[field.systemKey];
		if (!config) return null;
		const SystemInput = config.input;
		return (
			<FieldRow
				type={field.type}
				label={field.label}
				required={field.required}
				error={form.error(`system.${config.attribute}`)}
				help={field.helpText ?? undefined}
				disabled={saving}
			>
				<SystemInput
					id={form.systemId(config.attribute)}
					value={form.draft.system[config.attribute]}
					onChange={(value) => form.setSystem(config.attribute, value)}
					required={field.required}
					disabled={saving}
				/>
			</FieldRow>
		);
	}

	const partErrors: Partial<Record<AddressPart, string>> = {};
	if (field.type === "address") {
		for (const part of ADDRESS_PARTS) {
			const message = form.error(`values.${field.id}.${part}`);
			if (message) partErrors[part] = message;
		}
	}

	return (
		<FieldInputRow
			id={form.customId(field.id)}
			field={field}
			entity={adapter.entity}
			value={form.draft.values[field.id]}
			onChange={(value) => form.setCustom(field.id, value)}
			error={form.error(`values.${field.id}`)}
			partErrors={partErrors}
			disabled={saving}
		/>
	);
}
