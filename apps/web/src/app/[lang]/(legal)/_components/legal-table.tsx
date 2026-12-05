import type { MDXComponents } from "mdx/types";

/**
 * Tables in a legal text (SPEC-0013 P-14), styled with the design tokens.
 * A wide table scrolls sideways instead of widening the page on a phone (R12).
 */
export const legalTableComponents = {
	table: ({ children, ...props }) => (
		<div className="w-full overflow-x-auto">
			<table {...props} className="w-full border-collapse font-body-sm">
				{children}
			</table>
		</div>
	),
	th: (props) => (
		<th
			{...props}
			className="border border-border bg-surface-sunken px-3 py-2 text-start align-top text-text-bold"
		/>
	),
	td: (props) => (
		<td {...props} className="border border-border px-3 py-2 align-top" />
	),
} satisfies MDXComponents;
