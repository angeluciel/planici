import type { LucideIcon } from "lucide-react";
import React from "react";
import { FieldHint } from "./field-hint";
import {
	type FieldStatus,
	type FieldVariant,
	inputVariants,
} from "./input-variants";

interface InputProps
	extends Omit<React.ComponentPropsWithoutRef<"input">, "size"> {
	label?: string;
	help?: string; // Subtitle below the input
	variant?: FieldVariant;
	status?: FieldStatus;
	leadingIcon?: LucideIcon;
	trailingIcon?: LucideIcon;
	onTrailingIconClick?: () => void;
	trailingIconLabel?: string;
}

export function Input({
	label,
	help,
	variant = "primary",
	status = "default",
	disabled = false,
	leadingIcon: LeadingIcon,
	trailingIcon: TrailingIcon,
	onTrailingIconClick,
	trailingIconLabel,
	className,
	id,
	...props
}: Readonly<InputProps>) {
	const autoId = React.useId();
	const inputId = id ?? autoId;
	const hintId = `${inputId}-hint`;

	const s = inputVariants({ variant, status, disabled });
	const isInteractive = Boolean(onTrailingIconClick);

	return (
		<div className={s.root({ class: className })}>
			{label && (
				<label htmlFor={inputId} className={s.label()}>
					{label}
				</label>
			)}
			<div className={s.textfield()}>
				{LeadingIcon && (
					<span aria-hidden className={s.leading()}>
						<LeadingIcon />
					</span>
				)}

				<input
					{...props}
					disabled={disabled}
					id={inputId}
					className={s.input()}
					aria-invalid={status === "error" || undefined}
					aria-describedby={help ? hintId : undefined}
				/>

				{TrailingIcon &&
					(isInteractive ? (
						<button
							type="button"
							onClick={onTrailingIconClick}
							aria-label={trailingIconLabel}
							disabled={disabled}
							className={s.trailing({ class: s.trailingButton() })}
						>
							<TrailingIcon />
						</button>
					) : (
						<span aria-hidden className={s.trailing()}>
							<TrailingIcon />
						</span>
					))}
			</div>

			<FieldHint id={hintId} status={status} disabled={disabled} text={help} />
		</div>
	);
}
