"use client";

import { ChevronDownIcon } from "lucide-react";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuTrigger,
} from "../overlays/dropdown";

// Filter or sort of a list: a button that shows the current choice and opens
// the others. `label` says what is being chosen; only assistive tech gets it.
export function Picker<T extends string>({
	label,
	value,
	options,
	onChange,
}: Readonly<{
	label: string;
	value: T;
	options: readonly { value: T; label: string }[];
	onChange: (value: T) => void;
}>) {
	const current = options.find((option) => option.value === value);
	return (
		<DropdownMenu>
			<DropdownMenuTrigger className="flex h-10 w-full min-w-36 cursor-pointer items-center justify-between gap-2 rounded-md border border-border bg-surface-sunken px-2 font-body-sm text-text-bold transition-colors duration-100 hover:border-border-bold hover:bg-surface-hovered focus-visible:outline-2 focus-visible:outline-border-focused data-popup-open:border-border-focused">
				<span className="min-w-0 truncate text-left">
					<span className="sr-only">{label}: </span>
					{current?.label}
				</span>
				<ChevronDownIcon
					aria-hidden="true"
					className="size-4 shrink-0 text-icon-subtle"
				/>
			</DropdownMenuTrigger>
			<DropdownMenuContent className="w-auto min-w-(--anchor-width)">
				<DropdownMenuRadioGroup
					value={value}
					onValueChange={(next) => {
						const chosen = options.find((option) => option.value === next);
						if (chosen) onChange(chosen.value);
					}}
				>
					{options.map((option) => (
						<DropdownMenuRadioItem
							key={option.value}
							value={option.value}
							closeOnClick
						>
							{option.label}
						</DropdownMenuRadioItem>
					))}
				</DropdownMenuRadioGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
