import React from "react";
import { FieldBox, FieldSlot } from "./field-box";
import { FieldHint } from "./field-hint";
import { type FieldStatus, inputVariants } from "./input-variants";

interface TextareaProps
	extends Omit<React.ComponentPropsWithoutRef<"textarea">, "children"> {
	label?: string;
	help?: string; // Subtitle below the field (or its error)
	status?: FieldStatus;
}

// Multi-line sibling of Input: same label, border, status and hint slots.
export function Textarea({
	label,
	help,
	status = "default",
	className,
	id,
	rows = 4,
	disabled = false,
	...props
}: Readonly<TextareaProps>) {
	const autoId = React.useId();
	const textareaId = id ?? autoId;
	const hintId = `${textareaId}-hint`;

	const s = inputVariants({ status, disabled });

	return (
		<div className={s.root({ class: className })}>
			{label && (
				<label htmlFor={textareaId} className={s.label()}>
					{label}
				</label>
			)}
			<FieldBox
				className={s.textfield({ class: "items-start" })}
				disabled={disabled}
			>
				<FieldSlot className="flex min-w-0 flex-1">
					<textarea
						{...props}
						id={textareaId}
						rows={rows}
						disabled={disabled}
						className={s.input({ class: "resize-y" })}
						aria-invalid={status === "error" || undefined}
						aria-describedby={help ? hintId : undefined}
					/>
				</FieldSlot>
			</FieldBox>

			<FieldHint id={hintId} status={status} disabled={disabled} text={help} />
		</div>
	);
}
