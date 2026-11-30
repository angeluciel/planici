import type { MDXComponents } from "mdx/types";
import { legalHeadingComponents } from "@/app/[lang]/(legal)/_components/legal-section-heading";

// The only MDX is the legal texts: their section headings link to themselves (SPEC-0013 P-7).
export function useMDXComponents(components: MDXComponents): MDXComponents {
	return { ...legalHeadingComponents, ...components };
}
