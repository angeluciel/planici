import type { Locale } from "@planici/i18n";
import type { LegalDocument } from "@planici/schemas";
import type { MDXContent } from "mdx/types";

type LegalTextLoader = () => Promise<{ default: MDXContent }>;

/**
 * Every published text, by document, version and language (SPEC-0013 R3, P-8).
 * Texts are added by the owner as `<doc>/<YYYY-MM-DD>.<locale>.mdx`, listed in
 * published.json and here, e.g.
 * `"2026-08-26": { "pt-BR": () => import("./terms/2026-08-26.pt-BR.mdx") }`.
 */
export const LEGAL_TEXTS: Record<
	LegalDocument,
	Record<string, Partial<Record<Locale, LegalTextLoader>>>
> = {
	terms: {
		"2026-11-30": {
			"pt-BR": () => import("./terms/2026-11-30.pt-BR.mdx"),
			"en-US": () => import("./terms/2026-11-30.en-US.mdx"),
		},
	},
	privacy: {
		"2026-11-30": {
			"pt-BR": () => import("./privacy/2026-11-30.pt-BR.mdx"),
			"en-US": () => import("./privacy/2026-11-30.en-US.mdx"),
		},
		"2026-12-16": {
			"pt-BR": () => import("./privacy/2026-12-16.pt-BR.mdx"),
			"en-US": () => import("./privacy/2026-12-16.en-US.mdx"),
		},
	},
};
