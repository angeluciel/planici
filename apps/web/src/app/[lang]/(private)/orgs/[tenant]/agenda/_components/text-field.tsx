"use client";

import { type ComponentPropsWithoutRef, type ReactNode, useId } from "react";
import { FieldBox, FieldSlot } from "@/components/ui/inputs/field-box";
import { FieldHint } from "@/components/ui/inputs/field-hint";
import { inputVariants } from "@/components/ui/inputs/input-variants";

type TextFieldProps = Omit<ComponentPropsWithoutRef<"input">, "size"> & {
	label: string;
	// beside the label, outside it: "(dia seguinte)"
	labelNote?: ReactNode;
	// shown under the field; marks it invalid
	error?: string;
	// marks the field invalid when the message is shown somewhere else
	invalid?: boolean;
	// the id of a message elsewhere that describes the field
	describedBy?: string;
};

// The dialog's text input: the shared Input look, with a note beside the label (Input's
// label is plain text) and the error wired to the field.
export function TextField({
	label,
	labelNote,
	error,
	invalid,
	describedBy,
	id,
	className,
	disabled = false,
	...props
}: Readonly<TextFieldProps>) {
	const autoId = useId();
	const inputId = id ?? autoId;
	const hintId = `${inputId}-hint`;
	const failing = Boolean(error) || invalid === true;
	const s = inputVariants({ status: failing ? "error" : "default", disabled });

	return (
		<div className={s.root({ class: ["min-w-0", className] })}>
			<div className="flex items-baseline gap-2">
				<label htmlFor={inputId} className={s.label({ class: "w-auto" })}>
					{label}
				</label>
				{labelNote && (
					<span className="font-body-xs text-text-secondary">{labelNote}</span>
				)}
			</div>
			<FieldBox className={s.textfield()} disabled={disabled}>
				<FieldSlot className="flex min-w-0 flex-1">
					<input
						{...props}
						disabled={disabled}
						id={inputId}
						className={s.input()}
						aria-invalid={failing || undefined}
						aria-describedby={
							[error ? hintId : null, describedBy].filter(Boolean).join(" ") ||
							undefined
						}
					/>
				</FieldSlot>
			</FieldBox>
			<FieldHint
				id={hintId}
				status={error ? "error" : "default"}
				disabled={disabled}
				text={error}
			/>
		</div>
	);
}
