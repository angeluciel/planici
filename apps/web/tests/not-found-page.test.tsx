// SPEC-0011 AC-0011-04: the profile link of the screen leads to /@me.
// SPEC-0015 AC-0015-01, AC-0015-02, AC-0015-03, AC-0015-08: the "page not found"
// screen in the address's language (real messages) and the catch-all page that
// sends every unknown address under a language to it. Status 404, route
// precedence and the layout are framework behavior, covered by the manual
// checks of the plan (M-1 to M-5).
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import NotFound from "@/app/[lang]/not-found";
import { renderInLocale, translator } from "./legal-harness";

vi.mock("@/i18n/navigation", async () =>
	(await import("./legal-harness")).localeNavigationMock(),
);
vi.mock("next/navigation", async () =>
	(await import("./legal-harness")).navigationMock(),
);

afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
});

describe("page-not-found screen", () => {
	it("AC-0015-01 shows the page-not-found screen in Portuguese", () => {
		const t = translator("pt-BR", "not-found");

		renderInLocale("pt-BR", <NotFound />);

		expect(
			screen.getByRole("heading", { level: 2, name: "Página não encontrada" }),
		).toBeTruthy();
		expect(screen.getByText(t("content"))).toBeTruthy();
		expect(screen.getByRole("button", { name: t("button") })).toBeTruthy();
		expect(screen.getByRole("link", { name: t("profile") })).toBeTruthy();
	});

	it("AC-0015-02 shows the page-not-found screen in English", () => {
		const t = translator("en-US", "not-found");

		renderInLocale("en-US", <NotFound />);

		expect(
			screen.getByRole("heading", { level: 2, name: "Page not found" }),
		).toBeTruthy();
		expect(screen.getByText(t("content"))).toBeTruthy();
		expect(screen.getByRole("button", { name: t("button") })).toBeTruthy();
		expect(screen.getByRole("link", { name: t("profile") })).toBeTruthy();
	});
});

describe("page-not-found screen, profile link", () => {
	it.each([
		["pt-BR" as const, "/pt-BR/@me"],
		["en-US" as const, "/en-US/@me"],
	])("AC-0011-04 Ir ao perfil goes to /@me in the page's language (%s)", (locale, href) => {
		renderInLocale(locale, <NotFound />);

		const link = screen.getByRole("link", {
			name: translator(locale, "not-found")("profile"),
		});

		expect(link.getAttribute("href")).toBe(href);
	});
});

describe("catch-all page for an unknown address under a language", () => {
	it("AC-0015-01 AC-0015-02 AC-0015-03 the page for an unknown address under a language calls notFound", async () => {
		const { default: UnknownAddress } = await import(
			"@/app/[lang]/[...rest]/page"
		);

		expect(() => UnknownAddress()).toThrow("NEXT_NOT_FOUND");
	});

	it("AC-0015-08 the page for an unknown address makes no request and reads no organization", async () => {
		const fetchSpy = vi.fn();
		vi.stubGlobal("fetch", fetchSpy);
		const { default: UnknownAddress } = await import(
			"@/app/[lang]/[...rest]/page"
		);

		expect(() => UnknownAddress()).toThrow("NEXT_NOT_FOUND");
		expect(fetchSpy).not.toHaveBeenCalled();
		expect(screen.queryByText(/studio-/)).toBeNull();
	});
});
