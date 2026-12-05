// SPEC-0013 AC-0013-01, AC-0013-07, AC-0013-08, AC-0013-21, AC-0013-23: the
// document pages (current version, text in the page's language), the shared
// document view (section heading links) and the catch-all addresses below a
// document page. The texts are the obvious test content in tests/fixtures/legal;
// no real legal text lives here. The registry and LEGAL_VERSIONS are replaced,
// so the pages read the fixtures and a known current version.
import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LegalDocument } from "@/app/[lang]/(legal)/_components/legal-document";
import PrivacyPage from "@/app/[lang]/(legal)/privacy/page";
import TermsPage from "@/app/[lang]/(legal)/terms/page";
import cookies from "./fixtures/legal/cookies.mdx";
import headingsPtBr from "./fixtures/legal/headings.pt-BR.mdx";
import table from "./fixtures/legal/table.mdx";
import { renderInLocale } from "./legal-harness";

// The current versions, and a registry holding them plus an earlier Terms
// version whose text must never be shown.
const { registry } = vi.hoisted(() => ({
	registry: {
		terms: {
			"2026-08-26": {
				"pt-BR": () => import("./fixtures/legal/cookies.mdx"),
				"en-US": () => import("./fixtures/legal/cookies.mdx"),
			},
			"2026-12-01": {
				"pt-BR": () => import("./fixtures/legal/terms.pt-BR.mdx"),
				"en-US": () => import("./fixtures/legal/terms.en-US.mdx"),
			},
		},
		privacy: {
			"2026-12-15": {
				"pt-BR": () => import("./fixtures/legal/privacy.pt-BR.mdx"),
				"en-US": () => import("./fixtures/legal/privacy.en-US.mdx"),
			},
		},
	} as Record<string, Record<string, Record<string, unknown>>>,
}));

vi.mock("@/content/legal/registry", () => ({ LEGAL_TEXTS: registry }));
vi.mock("@planici/schemas", async (importOriginal) => ({
	...(await importOriginal<typeof import("@planici/schemas")>()),
	LEGAL_VERSIONS: { terms: "2026-12-01", privacy: "2026-12-15" },
}));
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn() }));
vi.mock("next/navigation", async () =>
	(await import("./forms-harness")).nextNavigationMock(),
);

const PAGES = { terms: TermsPage, privacy: PrivacyPage };

/** What Next renders at /{lang}/{doc}. */
async function renderPage(lang: "pt-BR" | "en-US", doc: keyof typeof PAGES) {
	const Page = PAGES[doc];
	renderInLocale(lang, await Page({ params: Promise.resolve({ lang }) }));
}

afterEach(() => {
	cleanup();
	window.history.pushState({}, "", "/");
});

describe("document page content", () => {
	it.each([
		{
			address: "/pt-BR/terms",
			lang: "pt-BR",
			doc: "terms",
			heading: "Termos de Serviço",
			versionLine: "Versão 2026-12-01",
			text: "FIXTURE terms pt-BR",
		},
		{
			address: "/en-US/terms",
			lang: "en-US",
			doc: "terms",
			heading: "Terms of Service",
			versionLine: "Version 2026-12-01",
			text: "FIXTURE terms en-US",
		},
		{
			address: "/pt-BR/privacy",
			lang: "pt-BR",
			doc: "privacy",
			heading: "Política de Privacidade",
			versionLine: "Versão 2026-12-15",
			text: "FIXTURE privacy pt-BR",
		},
		{
			address: "/en-US/privacy",
			lang: "en-US",
			doc: "privacy",
			heading: "Privacy Policy",
			versionLine: "Version 2026-12-15",
			text: "FIXTURE privacy en-US",
		},
	] as const)("AC-0013-01 shows the heading, version line and text of the current version ($address)", async ({
		lang,
		doc,
		heading,
		versionLine,
		text,
	}) => {
		await renderPage(lang, doc);

		expect(
			screen.getByRole("heading", { level: 1, name: heading }),
		).toBeTruthy();
		expect(screen.getByText(versionLine)).toBeTruthy();
		expect(screen.getByText(new RegExp(text))).toBeTruthy();
		// the text of the other language and of an earlier version are not shown
		expect(screen.queryByText(/FIXTURE cookies/)).toBeNull();
		expect(
			screen.queryByText(new RegExp(`FIXTURE ${doc} (?!${lang})`)),
		).toBeNull();
	});

	it("AC-0013-07 shows the current version's identifier on the page in both languages", async () => {
		await renderPage("pt-BR", "terms");
		expect(screen.getByText("Versão 2026-12-01")).toBeTruthy();
		cleanup();

		await renderPage("en-US", "terms");
		expect(screen.getByText("Version 2026-12-01")).toBeTruthy();
	});

	it("is not found while the current version has no text in the page's language", async () => {
		const privacy = registry.privacy["2026-12-15"];
		const english = privacy["en-US"];
		delete privacy["en-US"];
		try {
			await expect(renderPage("en-US", "privacy")).rejects.toThrow(
				"NEXT_NOT_FOUND",
			);
		} finally {
			privacy["en-US"] = english;
		}
	});
});

const catchAll = {
	terms: () => import("@/app/[lang]/(legal)/terms/[...rest]/page"),
	privacy: () => import("@/app/[lang]/(legal)/privacy/[...rest]/page"),
};

describe("addresses below a document page", () => {
	it.each([
		{ address: "/pt-BR/terms/2026-08-26", doc: "terms" },
		{ address: "/en-US/privacy/archive", doc: "privacy" },
	] as const)("AC-0013-08 an address below a document page calls notFound ($address)", async ({
		doc,
	}) => {
		const { default: UnknownLegalAddress } = await catchAll[doc]();

		expect(() => UnknownLegalAddress()).toThrow("NEXT_NOT_FOUND");
	});
});

describe("section heading links", () => {
	it.each([
		{
			lang: "pt-BR",
			name: "Link para a seção Cookies",
		},
		{
			lang: "en-US",
			name: "Link to the Cookies section",
		},
	] as const)("AC-0013-21 links each section heading to its own address with a named link ($lang)", ({
		lang,
		name,
	}) => {
		window.history.pushState({}, "", `/${lang}/privacy`);

		renderInLocale(
			lang,
			<LegalDocument doc="privacy" version="2026-12-15" Content={cookies} />,
		);

		const heading = screen.getByRole("heading", { level: 2 });
		expect(heading.getAttribute("id")).toBe("cookies");
		const link = within(heading).getByRole("link", { name });
		expect((link as HTMLAnchorElement).href).toBe(
			`${window.location.origin}/${lang}/privacy#cookies`,
		);
	});

	it("AC-0013-21 gives the document title no section link", () => {
		renderInLocale(
			"pt-BR",
			<LegalDocument doc="privacy" version="2026-12-15" Content={cookies} />,
		);

		const title = screen.getByRole("heading", { level: 1 });
		expect(within(title).queryByRole("link")).toBeNull();
	});

	it("AC-0013-23 derives heading identifiers with GitHub's rule", () => {
		window.history.pushState({}, "", "/pt-BR/terms");

		renderInLocale(
			"pt-BR",
			<LegalDocument doc="terms" version="2026-12-01" Content={headingsPtBr} />,
		);

		const headings = screen.getAllByRole("heading", { level: 2 });
		const hrefs = headings.map(
			(heading) =>
				(within(heading).getByRole("link") as HTMLAnchorElement).href,
		);
		const origin = window.location.origin;

		expect(headings.map((heading) => heading.id)).toEqual([
			"1-quem-somos",
			"retenção-de-dados",
			"exemplos",
			"exemplos-1",
		]);
		expect(hrefs).toEqual([
			`${origin}/pt-BR/terms#1-quem-somos`,
			`${origin}/pt-BR/terms#${encodeURI("retenção-de-dados")}`,
			`${origin}/pt-BR/terms#exemplos`,
			`${origin}/pt-BR/terms#exemplos-1`,
		]);
	});
});

describe("tables in a text", () => {
	it("P-14 shows a Markdown table as a table with header cells", () => {
		renderInLocale(
			"pt-BR",
			<LegalDocument doc="privacy" version="2026-12-15" Content={table} />,
		);

		const grid = screen.getByRole("table");
		expect(
			within(grid)
				.getAllByRole("columnheader")
				.map((cell) => cell.textContent),
		).toEqual(["Nome", "Duração"]);
		expect(
			within(grid).getByRole("cell", { name: "FIXTURE_COOKIE" }),
		).toBeTruthy();
	});
});
