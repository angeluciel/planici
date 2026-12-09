import type { MDXComponents } from "mdx/types";
import { useTranslations } from "next-intl";
import {
	type ComponentPropsWithoutRef,
	isValidElement,
	type ReactNode,
} from "react";

type Level = 2 | 3 | 4 | 5 | 6;

const LEVEL_CLASS: Record<Level, string> = {
	2: "font-heading-md",
	3: "font-heading-sm",
	4: "font-heading-xs",
	5: "font-heading-2xs",
	6: "font-heading-2xs",
};

function textOf(node: ReactNode): string {
	if (typeof node === "string" || typeof node === "number") return String(node);
	if (Array.isArray(node)) return node.map(textOf).join("");
	if (isValidElement<{ children?: ReactNode }>(node)) {
		return textOf(node.props.children);
	}
	return "";
}

/**
 * A section heading of a legal text with a link to its own address (SPEC-0013 R15).
 * The `id` comes from rehype-slug, GitHub's rule (R15, AC-0013-23).
 */
export function LegalSectionHeading({
	level,
	id,
	children,
}: Readonly<ComponentPropsWithoutRef<"h2"> & { level: Level }>) {
	const t = useTranslations("legal");
	const Heading = `h${level}` as const;

	return (
		<Heading
			id={id}
			className={`scroll-mt-4 text-text-bold ${LEVEL_CLASS[level]}`}
		>
			{children}
			{id && (
				<a
					href={`#${id}`}
					className="ms-2 text-text-secondary hover:text-text-link focus-visible:text-text-link"
				>
					<span aria-hidden>#</span>
					<span className="sr-only">
						{t("heading-link", { section: textOf(children) })}
					</span>
				</a>
			)}
		</Heading>
	);
}

export const legalHeadingComponents = {
	h2: (props) => <LegalSectionHeading level={2} {...props} />,
	h3: (props) => <LegalSectionHeading level={3} {...props} />,
	h4: (props) => <LegalSectionHeading level={4} {...props} />,
	h5: (props) => <LegalSectionHeading level={5} {...props} />,
	h6: (props) => <LegalSectionHeading level={6} {...props} />,
} satisfies MDXComponents;
