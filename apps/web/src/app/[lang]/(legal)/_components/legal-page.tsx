import type { Locale } from "@planici/i18n";
import {
	LEGAL_VERSIONS,
	type LegalDocument as LegalDocumentKind,
} from "@planici/schemas";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { LEGAL_TEXTS } from "@/content/legal/registry";
import { LegalDocument } from "./legal-document";

/** The current version of `doc` in the page's language; not found until its text exists (SPEC-0013 R4, P-12). */
export async function renderLegalPage(
	doc: LegalDocumentKind,
	params: Promise<{ lang: string }>,
) {
	const { lang } = await params;
	setRequestLocale(lang);

	const version = LEGAL_VERSIONS[doc];
	const load = LEGAL_TEXTS[doc][version]?.[lang as Locale];
	if (!load) notFound();

	const { default: Content } = await load();

	return <LegalDocument doc={doc} version={version} Content={Content} />;
}
