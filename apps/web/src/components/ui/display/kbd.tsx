// The cap of a keyboard key, such as "Esc" beside what the key does.
export function Kbd({ children }: Readonly<{ children: string }>) {
	return (
		<kbd className="inline-flex min-w-5 shrink-0 items-center justify-center rounded-sm border border-border bg-surface-sunken px-1 py-0.5 font-mono text-xs/4 font-medium text-text-secondary">
			{children}
		</kbd>
	);
}
