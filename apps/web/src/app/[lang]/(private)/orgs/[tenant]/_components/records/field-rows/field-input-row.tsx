"use client";

import type { Field } from "@planici/schemas";
import { useTranslations } from "next-intl";
import { Select } from "@/components/ui/select";
import { CONFIG } from "../field-inputs/simple-input";
import type { FieldInputProps } from "../field-inputs/types";
import { AddressInputRow } from "./address-input-row";
import { FieldRow } from "./field-row";
import { RowInput, RowTextarea, RowYesNo } from "./field-row-controls";

export type FieldInputRowProps = Omit<FieldInputProps, "label">;

// the format itself is the hint, the same in every language
const FORMATS: Partial<Record<Field["type"], string>> = {
	phone: "(11) 90000-0000",
	cpf: "000.000.000-00",
};

// The row of one custom field on a new or edit page, by its type. The system
// fields (duration, price…) use `FieldRow` with `RowInput` directly.
export function FieldInputRow(props: Readonly<FieldInputRowProps>) {
	const { id, field, value, onChange, error, disabled, entity } = props;
	const t = useTranslations(entity);

	if (field.type === "address") return <AddressInputRow {...props} />;

	const text = typeof value === "string" ? value : "";
	// a yes_no is never required (SPEC-0002 R8)
	const required = field.required && field.type !== "yes_no";
	const row = {
		type: field.type,
		label: field.label,
		required,
		error,
		help: field.helpText ?? undefined,
		disabled,
	};

	if (field.type === "yes_no") {
		return (
			<FieldRow {...row}>
				<RowYesNo
					id={id}
					checked={value === true}
					onChange={onChange}
					yes={t("view.yes")}
					no={t("view.no")}
					disabled={disabled}
				/>
			</FieldRow>
		);
	}

	if (field.type === "select") {
		const options = (field.options ?? []).map((option) => ({
			value: option.id,
			label: option.label,
		}));
		return (
			<FieldRow {...row}>
				<Select
					id={id}
					appearance="plain"
					label={field.label}
					value={text}
					placeholder={t("form.placeholder.select")}
					// "—" clears an optional choice (SPEC-0003, Decision 13)
					options={
						required
							? options
							: [{ value: "", label: t("view.empty") }, ...options]
					}
					invalid={Boolean(error)}
					disabled={disabled}
					onValueChange={onChange}
				/>
			</FieldRow>
		);
	}

	if (field.type === "long_text") {
		return (
			<FieldRow {...row}>
				<RowTextarea
					id={id}
					value={text}
					placeholder={t("form.placeholder.longText")}
					disabled={disabled}
					aria-required={required || undefined}
					onChange={onChange}
				/>
			</FieldRow>
		);
	}

	const config = CONFIG[field.type] ?? {};
	return (
		<FieldRow {...row}>
			<RowInput
				id={id}
				type={config.type ?? "text"}
				inputMode={config.inputMode}
				autoComplete={config.autoComplete}
				placeholder={
					FORMATS[field.type] ??
					t(
						field.type === "email"
							? "form.placeholder.email"
							: "form.placeholder.empty",
					)
				}
				value={text}
				disabled={disabled}
				aria-required={required || undefined}
				onChange={(event) =>
					onChange(
						config.mask ? config.mask(event.target.value) : event.target.value,
					)
				}
			/>
		</FieldRow>
	);
}
