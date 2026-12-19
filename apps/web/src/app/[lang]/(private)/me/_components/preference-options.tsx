"use client";

import { CheckIcon, type LucideIcon } from "lucide-react";
import { useId } from "react";

export type PreferenceOption<T extends string> = {
	value: T;
	label: string;
	hint?: string;
	icon?: LucideIcon;
};

// A single choice that saves in place (SPEC-0011 §4.5): one radio per option, a
// check on the current one. `value` is what is stored, or what is being stored
// while the answer is awaited; the parent puts the previous one back on failure.
export function PreferenceOptions<T extends string>({
	legend,
	options,
	value,
	onChange,
}: Readonly<{
	legend: string;
	options: readonly PreferenceOption<T>[];
	value: T;
	onChange: (value: T) => void;
}>) {
	const group = useId();

	return (
		<div role="radiogroup" aria-label={legend} className="flex flex-col gap-4">
			{options.map(({ value: option, label, hint, icon: Icon }) => {
				const id = `${group}-${option}`;
				return (
					<label
						key={option}
						className="relative flex cursor-pointer items-center gap-3 rounded-md p-3 hover:bg-surface-hovered active:bg-surface-pressed has-checked:bg-surface-hovered has-focus-visible:outline-2 has-focus-visible:outline-border-focused"
					>
						<input
							type="radio"
							name={group}
							value={option}
							checked={value === option}
							onChange={() => onChange(option)}
							aria-labelledby={`${id}-label`}
							aria-describedby={hint ? `${id}-hint` : undefined}
							className="peer sr-only"
						/>
						{Icon && (
							<Icon aria-hidden="true" className="size-6 shrink-0 text-icon" />
						)}
						<span className="flex min-w-0 flex-1 flex-col">
							<span
								id={`${id}-label`}
								className="font-body-lg font-bold text-text-bold"
							>
								{label}
							</span>
							{hint && (
								<span
									id={`${id}-hint`}
									className="font-body-md text-text-secondary"
								>
									{hint}
								</span>
							)}
						</span>
						<CheckIcon
							aria-hidden="true"
							className="size-6 shrink-0 text-icon-selected opacity-0 peer-checked:opacity-100"
						/>
					</label>
				);
			})}
		</div>
	);
}
