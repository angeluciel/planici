import { tv } from "tailwind-variants";

// Small label beside a name: a template, a version, a status. For a tag that
// is a link, put `tagVariants({ interactive: true })` on the link.
export const tagVariants = tv({
	base: "inline-flex max-w-full shrink-0 items-center rounded-sm border border-border bg-surface px-1.5 py-0.5 font-body-xs text-text-secondary",
	variants: {
		interactive: {
			true: "hover:border-border-bold hover:text-text-primary focus-visible:outline-2 focus-visible:outline-border-focused",
		},
	},
});

export function Tag({ children }: Readonly<{ children: React.ReactNode }>) {
	return (
		<span className={tagVariants()}>
			<span className="truncate">{children}</span>
		</span>
	);
}
