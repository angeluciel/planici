"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { type AddressPart, BRAZIL_STATES } from "@planici/schemas";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Select } from "@/components/ui/inputs/select";
import { type AddressDraft, emptyAddress } from "../field-value";
import { maskCep } from "../masks";
import type { FieldInputRowProps } from "./field-input-row";
import { FieldGroupRow, FieldRowMessage, RequiredMark } from "./field-row";
import { RowInput } from "./field-row-controls";

const TEXT_PARTS = [
	{ part: "cep", autoComplete: "postal-code" },
	{ part: "street", autoComplete: "address-line1" },
	{ part: "number", autoComplete: "off" },
	{ part: "complement", autoComplete: "address-line2" },
	{ part: "district", autoComplete: "off" },
	{ part: "city", autoComplete: "address-level2" },
] as const;

const LINE =
	"border-border border-b py-0.5 transition-colors duration-100 focus-within:border-border-focused data-invalid:border-border-danger";

// An address: its seven inputs in the value's place (SPEC-0017 R6). The CEP
// input carries the field's id, so the form can focus it.
export function AddressInputRow({
	id,
	field,
	value,
	onChange,
	error,
	partErrors = {},
	disabled,
	entity,
}: Readonly<FieldInputRowProps>) {
	const t = useTranslations(entity);
	const draft: AddressDraft = {
		...emptyAddress(),
		...(typeof value === "object" && value
			? (value as Partial<AddressDraft>)
			: {}),
	};
	const set = (part: AddressPart, next: string) =>
		onChange({ ...draft, [part]: next });

	const part = (name: AddressPart, control: ReactNode) => (
		<BaseField.Root
			key={name}
			invalid={Boolean(partErrors[name])}
			disabled={disabled}
			className="flex min-w-0 flex-col"
		>
			<BaseField.Label
				nativeLabel={name !== "state"}
				render={name === "state" ? <div /> : undefined}
				className="font-body-caption text-text-secondary data-invalid:text-text-status-danger"
			>
				{t(`form.address.${name}`)}
				{field.required && name !== "complement" && <RequiredMark />}
			</BaseField.Label>
			<div className={LINE} data-invalid={partErrors[name] ? "" : undefined}>
				{control}
			</div>
			<FieldRowMessage error={partErrors[name]} />
		</BaseField.Root>
	);

	return (
		<FieldGroupRow
			type={field.type}
			label={field.label}
			required={field.required}
			error={error}
			help={field.helpText ?? undefined}
			disabled={disabled}
		>
			<div className="mt-1 grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2 md:mt-0">
				{TEXT_PARTS.map(({ part: name, autoComplete }) =>
					part(
						name,
						<RowInput
							id={name === "cep" ? id : `${id}-${name}`}
							value={draft[name]}
							inputMode={name === "cep" ? "numeric" : undefined}
							autoComplete={autoComplete}
							placeholder={t("form.placeholder.empty")}
							disabled={disabled}
							onChange={(event) =>
								set(
									name,
									name === "cep"
										? maskCep(event.target.value)
										: event.target.value,
								)
							}
						/>,
					),
				)}
				{part(
					"state",
					<Select
						id={`${id}-state`}
						appearance="plain"
						label={t("form.address.state")}
						value={draft.state}
						placeholder={t("form.placeholder.select")}
						options={[
							{ value: "", label: t("view.empty") },
							...BRAZIL_STATES.map((state) => ({ value: state, label: state })),
						]}
						invalid={Boolean(partErrors.state)}
						disabled={disabled}
						onValueChange={(next) => set("state", next)}
					/>,
				)}
			</div>
		</FieldGroupRow>
	);
}
