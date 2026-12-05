import type { MDXComponents } from "mdx/types";
import { legalHeadingComponents } from "@/app/[lang]/(legal)/_components/legal-section-heading";
import { legalTableComponents } from "@/app/[lang]/(legal)/_components/legal-table";

// The only MDX is the legal texts: section headings link to themselves (SPEC-0013 P-7), tables use the tokens (P-14).
export function useMDXComponents(components: MDXComponents): MDXComponents {
	return { ...legalHeadingComponents, ...legalTableComponents, ...components };
}
