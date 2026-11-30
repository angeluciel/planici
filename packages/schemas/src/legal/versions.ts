export type LegalDocument = "terms" | "privacy";

export type LegalVersions = Readonly<Record<LegalDocument, string>>;

// Current version of each legal document (SPEC-0013 R3): a `YYYY-MM-DD` label the owner
// chooses, current once its release goes live. The web app shows and stamps it; the API
// refuses a registration that names another one (`terms.outdated`, `privacy.outdated`).
// Any change of a published text needs a new version (R13).
export const LEGAL_VERSIONS: LegalVersions = {
	terms: "2026-08-26",
	privacy: "2026-08-26",
};
