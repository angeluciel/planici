import type { LegalDocument as LegalDocumentKind } from "@planici/schemas";
import type { MDXContent } from "mdx/types";
import { useTranslations } from "next-intl";
import { legalHeadingComponents } from "./legal-section-heading";
import { legalTableComponents } from "./legal-table";

const LEGAL_COMPONENTS = { ...legalHeadingComponents, ...legalTableComponents };

/** One version of a legal document in one language (SPEC-0013 R4). */
export function LegalDocument({
	doc,
	version,
	Content,
}: Readonly<{ doc: LegalDocumentKind; version: string; Content: MDXContent }>) {
	const t = useTranslations("legal");

	return (
		<article className="flex flex-col gap-6">
			<header className="flex flex-col gap-1">
				<h1 className="font-heading-lg text-text-bold">{t(`${doc}.title`)}</h1>
				<p className="font-body-sm text-text-secondary">
					{t(`${doc}.updated`, { version })}
				</p>
			</header>
			<div className="flex flex-col gap-4 font-body-md text-text-primary [&_a]:text-text-link [&_ol]:list-decimal [&_ol]:ps-6 [&_ul]:list-disc [&_ul]:ps-6">
				<Content components={LEGAL_COMPONENTS} />
			</div>
		</article>
	);
}
