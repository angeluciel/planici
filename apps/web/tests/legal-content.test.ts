// @vitest-environment node
// SPEC-0013 AC-0013-25, AC-0013-26, AC-0013-27 (R13, R14, P-9): the checks on
// the legal texts, run on fixture file lists; one test runs them on the real
// content folder (expected to fail until the owner adds the texts, P-12), and
// readMainManifest runs against throw-away git repositories.
// No hash or text of a real document is written here.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
	LEGAL_VERSIONS,
	type LegalDocument,
	type LegalVersions,
} from "@planici/schemas";
import { afterEach, describe, expect, it } from "vitest";
import {
	checkLegalContent,
	type LegalText,
	readMainManifest,
} from "./legal-content-check";

const HASH_OLD = "a".repeat(64);
const HASH_NEW = "b".repeat(64);
const HASH_OTHER = "c".repeat(64);

const NAME: Record<LegalDocument, string> = {
	terms: "Terms of Service",
	privacy: "Privacy Policy",
};

function text(
	document: LegalDocument,
	version: string,
	locale: "pt-BR" | "en-US",
	sha256: string = HASH_OTHER,
): LegalText {
	return { document, version, locale, sha256 };
}

/** Both languages of one version of one document. */
function both(document: LegalDocument, version: string, sha256 = HASH_OTHER) {
	return [
		text(document, version, "pt-BR", sha256),
		text(document, version, "en-US", sha256),
	];
}

const CURRENT: LegalVersions = { terms: "2026-12-01", privacy: "2026-12-15" };

/** A complete, consistent set: both current versions, on main already. */
function consistent() {
	const files = [
		...both("terms", "2026-12-01"),
		...both("privacy", "2026-12-15"),
	];
	return { files, manifest: files, mainManifest: files, current: CURRENT };
}

function names(
	message: string,
	document: LegalDocument,
	version: string,
	locale: string,
) {
	return (
		message.includes(NAME[document]) &&
		message.includes(version) &&
		message.includes(locale)
	);
}

describe("checkLegalContent", () => {
	it("accepts a complete set whose entries match its files and main", () => {
		expect(checkLegalContent(consistent())).toEqual([]);
	});

	it.each([
		{ how: "alone", together: false },
		{ how: "together with its entry", together: true },
	])("AC-0013-25 fails naming document, version and language when a published text changes, $how", ({
		together,
	}) => {
		const input = consistent();
		const changed = text("terms", "2026-12-01", "pt-BR", HASH_NEW);
		const original = text("terms", "2026-12-01", "pt-BR", HASH_OLD);
		const swap = (list: LegalText[]) =>
			list.map((t) =>
				t.document === "terms" &&
				t.version === "2026-12-01" &&
				t.locale === "pt-BR"
					? changed
					: t,
			);
		const asPublished = (list: LegalText[]) =>
			list.map((t) =>
				t.document === "terms" &&
				t.version === "2026-12-01" &&
				t.locale === "pt-BR"
					? original
					: t,
			);

		const failures = checkLegalContent({
			files: swap(input.files),
			manifest: together ? swap(input.manifest) : asPublished(input.manifest),
			mainManifest: asPublished(input.mainManifest),
			current: input.current,
		});

		expect(failures.length).toBeGreaterThan(0);
		expect(failures.some((m) => names(m, "terms", "2026-12-01", "pt-BR"))).toBe(
			true,
		);
		// a changed text never gets a hash to copy into the manifest
		for (const message of failures) {
			expect(message).not.toContain(HASH_NEW);
		}
	});

	it.each([
		{ how: "alone", together: false },
		{ how: "together with its entry", together: true },
	])("AC-0013-26 fails naming document, version and language when a published text is removed, $how", ({
		together,
	}) => {
		const files = [
			...both("privacy", "2026-12-01"),
			...both("privacy", "2027-03-01"),
			...both("terms", "2026-12-01"),
		];
		const withoutText = files.filter(
			(t) =>
				!(
					t.version === "2026-12-01" &&
					t.document === "privacy" &&
					t.locale === "en-US"
				),
		);

		const failures = checkLegalContent({
			files: withoutText,
			manifest: together ? withoutText : files,
			mainManifest: files,
			current: { terms: "2026-12-01", privacy: "2027-03-01" },
		});

		expect(failures.length).toBeGreaterThan(0);
		expect(
			failures.some((m) => names(m, "privacy", "2026-12-01", "en-US")),
		).toBe(true);
		for (const message of failures) {
			expect(message).not.toContain(HASH_OTHER);
		}
	});

	it("AC-0013-27 fails naming document, version and language when the current version lacks a language", () => {
		const files = [
			text("terms", "2026-12-01", "pt-BR"),
			...both("privacy", "2026-12-15"),
		];

		const failures = checkLegalContent({
			files,
			manifest: files,
			mainManifest: [],
			current: CURRENT,
		});

		expect(failures.length).toBeGreaterThan(0);
		expect(failures.some((m) => names(m, "terms", "2026-12-01", "en-US"))).toBe(
			true,
		);
		// nothing is wrong with the texts that are there
		expect(failures.some((m) => names(m, "terms", "2026-12-01", "pt-BR"))).toBe(
			false,
		);
	});

	it("AC-0013-27 does not accept the other language in its place", () => {
		const files = [
			text("terms", "2026-12-01", "en-US"),
			...both("privacy", "2026-12-15"),
		];

		const failures = checkLegalContent({
			files,
			manifest: files,
			mainManifest: [],
			current: CURRENT,
		});

		expect(failures.some((m) => names(m, "terms", "2026-12-01", "pt-BR"))).toBe(
			true,
		);
	});

	it("P-9 rule 4 fails a text file with no entry and prints its hash so it can be listed", () => {
		const input = consistent();
		const unlisted = text("terms", "2027-01-10", "pt-BR", HASH_NEW);

		const failures = checkLegalContent({
			...input,
			files: [...input.files, unlisted],
		});

		const message = failures.find((m) =>
			names(m, "terms", "2027-01-10", "pt-BR"),
		);
		expect(message).toBeDefined();
		expect(message).toContain(HASH_NEW);
	});

	it("P-9 rule 1 accepts a new entry that main does not have yet", () => {
		const input = consistent();

		expect(checkLegalContent({ ...input, mainManifest: [] })).toEqual([]);
	});
});

// ------------------------------------------------------- readMainManifest

const MANIFEST_PATH = "apps/web/src/content/legal/published.json";
const roots: string[] = [];

function run(cwd: string, args: string[]) {
	return execFileSync("git", args, {
		cwd,
		encoding: "utf8",
		stdio: ["ignore", "pipe", "pipe"],
		env: {
			...process.env,
			GIT_CONFIG_GLOBAL: "/dev/null",
			GIT_CONFIG_SYSTEM: "/dev/null",
		},
	});
}

function repo(options: { withRef: boolean; manifest?: LegalText[] }) {
	const root = mkdtempSync(join(tmpdir(), "planici-legal-"));
	roots.push(root);
	run(root, ["init", "--quiet", "--initial-branch=main"]);
	writeFileSync(join(root, "README.md"), "fixture\n");
	if (options.manifest) {
		mkdirSync(dirname(join(root, MANIFEST_PATH)), { recursive: true });
		writeFileSync(join(root, MANIFEST_PATH), JSON.stringify(options.manifest));
	}
	run(root, ["add", "-A"]);
	run(root, [
		"-c",
		"user.name=fixture",
		"-c",
		"user.email=fixture@example.test",
		"-c",
		"commit.gpgsign=false",
		"commit",
		"--quiet",
		"-m",
		"fixture",
	]);
	if (options.withRef) {
		run(root, ["update-ref", "refs/remotes/origin/main", "HEAD"]);
	}
	return (args: string[]) => run(root, args);
}

afterEach(() => {
	for (const root of roots.splice(0))
		rmSync(root, { recursive: true, force: true });
});

describe("readMainManifest", () => {
	it("fails naming the ref when origin/main is not available", () => {
		const git = repo({ withRef: false });

		expect(() => readMainManifest(git)).toThrow(/origin\/main/);
	});

	it("names the ref it was given", () => {
		const git = repo({ withRef: false });

		expect(() => readMainManifest(git, "origin/release")).toThrow(
			/origin\/release/,
		);
	});

	it("returns no entries when main has no published.json yet", () => {
		const git = repo({ withRef: true });

		expect(readMainManifest(git)).toEqual([]);
	});

	it("returns the entries published.json has on main", () => {
		const entries = [
			text("terms", "2026-12-01", "pt-BR", HASH_OLD),
			text("terms", "2026-12-01", "en-US", HASH_OLD),
		];
		const git = repo({ withRef: true, manifest: entries });

		expect(readMainManifest(git)).toEqual(entries);
	});
});

// ------------------------------------------------------------ real content

const WEB_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const REPO_ROOT = resolve(WEB_ROOT, "../..");
const LEGAL_DIR = join(WEB_ROOT, "src/content/legal");

function shippedTexts(): LegalText[] {
	const found: LegalText[] = [];
	for (const document of ["terms", "privacy"] as const) {
		let entries: string[] = [];
		try {
			entries = readdirSync(join(LEGAL_DIR, document));
		} catch {
			entries = [];
		}
		for (const file of entries) {
			const match = /^(\d{4}-\d{2}-\d{2})\.(pt-BR|en-US)\.mdx$/.exec(file);
			if (!match) continue;
			found.push({
				document,
				version: match[1],
				locale: match[2] as "pt-BR" | "en-US",
				sha256: createHash("sha256")
					.update(readFileSync(join(LEGAL_DIR, document, file)))
					.digest("hex"),
			});
		}
	}
	return found;
}

function publishedManifest(): LegalText[] {
	try {
		return JSON.parse(readFileSync(join(LEGAL_DIR, "published.json"), "utf8"));
	} catch {
		return [];
	}
}

describe("the shipped legal texts", () => {
	it("the shipped texts match published.json, published.json keeps every entry on main, and the current versions are complete", () => {
		const git = (args: string[]) => run(REPO_ROOT, args);

		const failures = checkLegalContent({
			files: shippedTexts(),
			manifest: publishedManifest(),
			mainManifest: readMainManifest(git),
			current: LEGAL_VERSIONS,
		});

		expect(failures).toEqual([]);
	});
});
