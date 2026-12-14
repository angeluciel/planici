"use client";

import type { AddressPart, Field } from "@planici/schemas";
import { useTranslations } from "next-intl";
import { Select } from "@/components/ui/inputs/select";
import { maskCpf, maskPhone } from "../masks";
import { AddressInputRow } from "./address-input-row";
import { FieldRow } from "./field-row";
import { RowInput, RowTextarea, RowYesNo } from "./field-row-controls";

// `value` is the form's own value (text, boolean for `yes_no`, an object of
// text for `address`; see field-value.ts).
export type FieldInputRowProps = {
	id: string;
	field: Field;
	value: unknown;
	onChange: (value: unknown) => void;
	// translated error of the field, or of the whole address
	error?: string;
	// translated errors of the address parts
	partErrors?: Partial<Record<AddressPart, string>>;
	disabled?: boolean;
	// the entity's copy namespace
	entity: string;
};

type Config = {
	type?: "text" | "date" | "email";
	inputMode?: "text" | "decimal" | "numeric" | "tel" | "email";
	autoComplete?: string;
	mask?: (value: string) => string;
	// the hint when the format itself is one, the same in every language
	format?: string;
};

// the types with a plain text input
const CONFIG: Partial<Record<Field["type"], Config>> = {
	text: {},
	full_name: { autoComplete: "name" },
	email: { type: "email", inputMode: "email", autoComplete: "email" },
	// the number input accepts "72,5" and "72.5" (Decision 7), so it is text
	number: { inputMode: "decimal" },
	date: { type: "date" },
	phone: {
		inputMode: "tel",
		autoComplete: "tel",
		mask: maskPhone,
		format: "(11) 90000-0000",
	},
	cpf: { inputMode: "numeric", mask: maskCpf, format: "000.000.000-00" },
};

// The row of one custom field on a new or edit page, by its type. `duration`
// and `money` are system-only (C-15): their inputs come from the adapter's
// `systemFields`.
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
					config.format ??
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
