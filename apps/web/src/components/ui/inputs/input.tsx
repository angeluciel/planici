import type { LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import React from "react";
import { scales, springs } from "@/utils/motion";
import { FieldBox, FieldIcon, FieldSlot } from "./field-box";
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
			<FieldBox className={s.textfield()} disabled={disabled}>
				{LeadingIcon && (
					<FieldSlot className={s.leading()}>
						<FieldIcon icon={LeadingIcon} />
					</FieldSlot>
				)}

				<FieldSlot className="flex min-w-0 flex-1">
					<input
						{...props}
						disabled={disabled}
						id={inputId}
						className={s.input()}
						aria-invalid={status === "error" || undefined}
						aria-describedby={help ? hintId : undefined}
					/>
				</FieldSlot>

				{TrailingIcon && (
					<FieldSlot className={s.trailing()}>
						{isInteractive ? (
							<motion.button
								type="button"
								onClick={onTrailingIconClick}
								aria-label={trailingIconLabel}
								disabled={disabled}
								whileTap={{ scale: scales.iconButton.tap }}
								transition={springs.snappy}
								className={s.trailingButton()}
							>
								<FieldIcon icon={TrailingIcon} />
							</motion.button>
						) : (
							<FieldIcon icon={TrailingIcon} />
						)}
					</FieldSlot>
				)}
			</FieldBox>

			<FieldHint id={hintId} status={status} disabled={disabled} text={help} />
		</div>
	);
}
