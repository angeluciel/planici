"use client";

import { useTranslations } from "next-intl";
import { maskPrice } from "@/lib/services/price";
import { RowInput } from "../../_components/records/field-rows/field-row-controls";
import type { SystemInputProps } from "../../_components/records/record-adapter";

const asText = (value: unknown) => (typeof value === "string" ? value : "");

// The three system fields of a service template (SPEC-0005 §11, Adapter).

export function ServiceNameInput({
	id,
	value,
	onChange,
	required,
	disabled,
}: Readonly<SystemInputProps>) {
	const t = useTranslations("services.form.placeholder");
	return (
		<RowInput
			id={id}
			autoComplete="off"
			placeholder={t("empty")}
			value={asText(value)}
			disabled={disabled}
			aria-required={required || undefined}
			onChange={(event) => onChange(event.target.value)}
		/>
	);
}

// Typed as text ("1h 30"), in any form R13 accepts.
export function ServiceDurationInput({
	id,
	value,
	onChange,
	required,
	disabled,
}: Readonly<SystemInputProps>) {
	return (
		<RowInput
			id={id}
			autoComplete="off"
			placeholder="1h 30"
			value={asText(value)}
			disabled={disabled}
			aria-required={required || undefined}
			onChange={(event) => onChange(event.target.value)}
		/>
	);
}

// The pt-BR mask: the digits typed fill the centavos, "15000" shows "150,00".
export function ServicePriceInput({
	id,
	value,
	onChange,
	required,
	disabled,
}: Readonly<SystemInputProps>) {
	return (
		<RowInput
			id={id}
			inputMode="numeric"
			autoComplete="off"
			placeholder="0,00"
			value={asText(value)}
			disabled={disabled}
			aria-required={required || undefined}
			onChange={(event) => onChange(maskPrice(event.target.value))}
		/>
	);
}
