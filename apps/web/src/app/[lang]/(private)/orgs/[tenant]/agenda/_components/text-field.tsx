"use client";

import { type ComponentPropsWithoutRef, type ReactNode, useId } from "react";
import { inputVariants } from "@/components/ui/inputs/input";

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
	...props
}: Readonly<TextFieldProps>) {
	const autoId = useId();
	const inputId = id ?? autoId;
	const hintId = `${inputId}-hint`;
	const failing = Boolean(error) || invalid === true;
	const s = inputVariants({ status: failing ? "error" : "default" });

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
			<div className={s.textfield()}>
				<input
					{...props}
					id={inputId}
					className={s.input()}
					aria-invalid={failing || undefined}
					aria-describedby={
						[error ? hintId : null, describedBy].filter(Boolean).join(" ") ||
						undefined
					}
				/>
			</div>
			<p
				id={hintId}
				className={s.hint()}
				role={error ? "alert" : undefined}
				aria-live="polite"
			>
				{error}
			</p>
		</div>
	);
}
