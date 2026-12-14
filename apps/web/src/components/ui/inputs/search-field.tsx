"use client";

import { SearchIcon } from "lucide-react";

// Search box of a list. `label` names it and is its placeholder.
export function SearchField({
	label,
	value,
	onChange,
}: Readonly<{
	label: string;
	value: string;
	onChange: (value: string) => void;
}>) {
	return (
		<div className="relative flex h-10 w-full min-w-0 items-center rounded-md border border-border bg-surface-sunken transition-colors duration-100 hover:border-border-bold focus-within:border-border-focused">
			<SearchIcon
				aria-hidden="true"
				className="pointer-events-none absolute left-2 size-4 text-icon-subtle"
			/>
			<input
				type="search"
				value={value}
				aria-label={label}
				placeholder={label}
				autoComplete="off"
				autoCorrect="off"
				autoCapitalize="off"
				data-bwignore="true"
				spellCheck={false}
				onChange={(event) => onChange(event.target.value)}
				className="size-full min-w-0 rounded-md bg-transparent pr-2 pl-8 font-body-sm text-text-primary outline-none placeholder:text-text-secondary"
			/>
		</div>
	);
}
