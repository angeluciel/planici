"use client";

import { useTranslations } from "next-intl";
import { RowInput } from "../../_components/records/field-rows/field-row-controls";
import { maskPhone } from "../../_components/records/masks";
import type { SystemInputProps } from "../../_components/records/record-adapter";

const asText = (value: unknown) => (typeof value === "string" ? value : "");

// The three system fields of a client template (SPEC-0004 §7, Adapter).

export function ClientNameInput({
	id,
	value,
	onChange,
	required,
	disabled,
}: Readonly<SystemInputProps>) {
	const t = useTranslations("clients.form.placeholder");
	return (
		<RowInput
			id={id}
			autoComplete="name"
			placeholder={t("empty")}
			value={asText(value)}
			disabled={disabled}
			aria-required={required || undefined}
			onChange={(event) => onChange(event.target.value)}
		/>
	);
}

export function ClientEmailInput({
	id,
	value,
	onChange,
	required,
	disabled,
}: Readonly<SystemInputProps>) {
	const t = useTranslations("clients.form.placeholder");
	return (
		<RowInput
			id={id}
			type="email"
			inputMode="email"
			autoComplete="email"
			placeholder={t("email")}
			value={asText(value)}
			disabled={disabled}
			aria-required={required || undefined}
			onChange={(event) => onChange(event.target.value)}
		/>
	);
}

export function ClientPhoneInput({
	id,
	value,
	onChange,
	required,
	disabled,
}: Readonly<SystemInputProps>) {
	return (
		<RowInput
			id={id}
			type="tel"
			inputMode="tel"
			autoComplete="tel"
			placeholder="(11) 90000-0000"
			value={asText(value)}
			disabled={disabled}
			aria-required={required || undefined}
			onChange={(event) => onChange(maskPhone(event.target.value))}
		/>
	);
}
