"use client";

import { useId } from "react";

// One choice among a few, all in view: a radio group drawn as joined buttons.
// Arrow keys move between the options, as in any radio group.
export function SegmentedControl<T extends string>({
	label,
	options,
	value,
	onChange,
}: Readonly<{
	// names the group; not shown
	label: string;
	options: readonly { value: T; label: string }[];
	value: T;
	onChange: (value: T) => void;
}>) {
	const name = useId();
	return (
		<fieldset className="flex h-10 w-fit shrink-0 gap-1 rounded-md border border-border bg-surface-sunken p-0.5">
			<legend className="sr-only">{label}</legend>
			{options.map((option) => (
				<label
					key={option.value}
					className="flex cursor-pointer items-center whitespace-nowrap rounded-sm px-3 font-body-sm text-text-secondary transition-colors duration-100 not-has-checked:hover:bg-surface-hovered not-has-checked:hover:text-text-primary has-checked:bg-background-selected has-checked:text-text-brand has-focus-visible:outline-2 has-focus-visible:outline-border-focused"
				>
					<input
						type="radio"
						name={name}
						value={option.value}
						checked={value === option.value}
						onChange={() => onChange(option.value)}
						className="sr-only"
					/>
					{option.label}
				</label>
			))}
		</fieldset>
	);
}
