// SPEC-0013 P-9 (R13, R14): the checks on the shipped legal texts. A pure
// function over file lists, plus the reader of main's published.json.
// A changed or removed text never gets its hash printed, so the way to make a
// failing check pass is a new version, not a copied hash.
import { type Locale, locales } from "@planici/i18n";
import type { LegalDocument, LegalVersions } from "@planici/schemas";
import { z } from "zod";

export type LegalText = {
	document: LegalDocument;
	version: string;
	locale: Locale;
	sha256: string;
};

export type LegalContent = {
	/** The text files in the content folder, with their hashes. */
	files: LegalText[];
	/** This branch's published.json. */
	manifest: LegalText[];
	/** published.json as it is on main. */
	mainManifest: LegalText[];
	current: LegalVersions;
};

const MANIFEST_PATH = "apps/web/src/content/legal/published.json";

const NAME: Record<LegalDocument, string> = {
	terms: "Terms of Service",
	privacy: "Privacy Policy",
};

const LegalTextSchema = z.object({
	document: z.enum(["terms", "privacy"]),
	version: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
	locale: z.enum(locales),
	sha256: z.string().regex(/^[0-9a-f]{64}$/),
});

const key = ({ document, version, locale }: Omit<LegalText, "sha256">) =>
	`${document}/${version}/${locale}`;

const label = ({ document, version, locale }: Omit<LegalText, "sha256">) =>
	`${NAME[document]} ${version} (${locale})`;

function byKey(list: LegalText[]) {
	return new Map(list.map((text) => [key(text), text]));
}

/** Every failure, each naming document, version and language; none means the texts are consistent. */
export function checkLegalContent({
	files,
	manifest,
	mainManifest,
	current,
}: LegalContent): string[] {
	const failures: string[] = [];
	const filesByKey = byKey(files);
	const listed = byKey(manifest);
	const listedOnMain = byKey(mainManifest);

	// 1. published.json is append-only against main (P-8)
	for (const entry of mainManifest) {
		const kept = listed.get(key(entry));
		if (!kept) {
			failures.push(
				`${label(entry)} is published on main but its published.json entry was removed. Published entries are never removed; publish a new version instead.`,
			);
		} else if (kept.sha256 !== entry.sha256) {
			failures.push(
				`${label(entry)} has a published.json entry that differs from main. A published text never changes; publish a new version instead.`,
			);
		}
	}

	// 2. every listed text is there, unchanged (R13)
	for (const entry of manifest) {
		const file = filesByKey.get(key(entry));
		if (!file) {
			failures.push(
				`${label(entry)} is listed in published.json but its text file is missing. A published text is never removed.`,
			);
		} else if (file.sha256 !== entry.sha256) {
			failures.push(
				`${label(entry)} text differs from its published.json entry. A published text never changes; publish a new version instead.`,
			);
		}
	}

	// 3. the current version of each document has every language (R14)
	for (const document of ["terms", "privacy"] as const) {
		const version = current[document];
		for (const locale of locales) {
			if (!filesByKey.has(key({ document, version, locale }))) {
				failures.push(
					`${label({ document, version, locale })} has no text. The current version needs its text in every language.`,
				);
			}
		}
	}

	// 4. a new text is listed before it ships; only here is a hash printed, so it can be copied
	for (const file of files) {
		if (listed.has(key(file)) || listedOnMain.has(key(file))) continue;
		failures.push(
			`${label(file)} has no published.json entry. Once the text is final, add ${JSON.stringify(file)} to published.json and the registry.`,
		);
	}

	return failures;
}

/**
 * published.json on `ref`, or no entries when it has none yet. A missing ref
 * fails loudly, so the append-only check is never skipped without notice.
 */
export function readMainManifest(
	git: (args: string[]) => string,
	ref = "origin/main",
): LegalText[] {
	try {
		git(["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]);
	} catch {
		throw new Error(
			`The legal text checks compare published.json with ${ref}, which is not available. Run: git fetch --no-tags --depth=1 origin main`,
		);
	}

	try {
		git(["cat-file", "-e", `${ref}:${MANIFEST_PATH}`]);
	} catch {
		return [];
	}

	return z
		.array(LegalTextSchema)
		.parse(JSON.parse(git(["show", `${ref}:${MANIFEST_PATH}`])));
}
