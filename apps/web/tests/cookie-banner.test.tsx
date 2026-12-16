// SPEC-0013 AC-0013-06: the cookie banner's Privacy Policy link reaches the
// policy page in the page's language, in the same tab, and the banner stays
// until the visitor makes a choice.
// SPEC-0022 (banner part): its description names marketing, its buttons save
// all three optional categories, and a choice saved before "Marketing" existed
// still holds.
// `@/i18n/navigation` is replaced by a Link that prefixes the page's locale
// (see legal-harness.tsx for why the real one cannot load under vitest).
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
	ConsentProvider,
	useConsent,
} from "@/components/consent/consent-provider";
import { CookieBanner } from "@/components/consent/cookie-banner";
import { parseConsent } from "@/lib/consent";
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

/** jsdom has no `cookieStore`; this one records the stored choices. */
function stubCookieStore() {
	const written: { name: string; value: string }[] = [];
	vi.stubGlobal("cookieStore", {
		set: async (cookie: { name: string; value: string }) => {
			written.push({ name: cookie.name, value: cookie.value });
		},
	});
	const lastChoice = () => {
		const last = written.at(-1);
		if (!last) return undefined;
		return JSON.parse(decodeURIComponent(last.value)).categories;
	};
	return { written, lastChoice };
}

function OpenPreferences() {
	const { openPreferences } = useConsent();
	return (
		<button type="button" onClick={openPreferences}>
			abrir preferências
		</button>
	);
}

describe("cookie banner", () => {
	it.each([
		{
			page: "/pt-BR/login",
			locale: "pt-BR",
			link: "Política de Privacidade",
			destination: "/pt-BR/privacy",
		},
		{
			page: "/en-US/login",
			locale: "en-US",
			link: "Privacy Policy",
			destination: "/en-US/privacy",
		},
	] as const)("AC-0013-06 links the Privacy Policy in the page's language and stays shown ($page)", ({
		locale,
		link,
		destination,
	}) => {
		const title = translator(locale, "consent.banner")("title");
		renderInLocale(
			locale,
			<ConsentProvider initial={null}>
				<CookieBanner />
			</ConsentProvider>,
		);

		const anchor = screen.getByRole("link", { name: link });
		expect(anchor.getAttribute("href")).toBe(destination);
		expect(anchor.getAttribute("target")).not.toBe("_blank");

		fireEvent.click(anchor);

		expect(screen.getByRole("region", { name: title })).toBeTruthy();
	});
});

describe("cookie banner, SPEC-0022", () => {
	it.each([
		{
			locale: "pt-BR",
			text: "Usamos cookies necessários para manter o Planici funcionando. Com sua permissão, também usamos cookies de preferências e poderemos usar cookies de análise e de marketing.",
		},
		{
			locale: "en-US",
			text: "We use necessary cookies to keep Planici working. With your permission, we also use preference cookies and may use analytics and marketing cookies.",
		},
	] as const)("AC-0022-29 the description names preference, analytics and marketing cookies ($locale)", ({
		locale,
		text,
	}) => {
		renderInLocale(
			locale,
			<ConsentProvider initial={null}>
				<CookieBanner />
			</ConsentProvider>,
		);

		expect(screen.getByText(text)).toBeTruthy();
	});

	it.each([
		{
			button: "Aceitar todos",
			expected: { preferences: true, analytics: true, marketing: true },
		},
		{
			button: "Rejeitar todos",
			expected: { preferences: false, analytics: false, marketing: false },
		},
	])("AC-0022-30 $button saves all three categories", async ({
		button,
		expected,
	}) => {
		const { lastChoice } = stubCookieStore();
		renderInLocale(
			"pt-BR",
			<ConsentProvider initial={null}>
				<CookieBanner />
			</ConsentProvider>,
		);

		fireEvent.click(screen.getByRole("button", { name: button }));

		await waitFor(() => expect(lastChoice()).toEqual(expected));
	});

	it("AC-0022-27 a choice saved before this change shows no banner and keeps Marketing off", async () => {
		const old = encodeURIComponent(
			JSON.stringify({
				v: 1,
				timestamp: "2026-11-30T12:00:00.000Z",
				categories: { preferences: true, analytics: false },
			}),
		);
		renderInLocale(
			"pt-BR",
			<ConsentProvider initial={parseConsent(old)}>
				<CookieBanner />
				<OpenPreferences />
			</ConsentProvider>,
		);

		expect(
			screen.queryByRole("region", { name: "Sua privacidade" }),
		).toBeNull();
		fireEvent.click(screen.getByRole("button", { name: "abrir preferências" }));
		const marketing = await screen.findByRole("switch", { name: "Marketing" });

		expect(marketing.getAttribute("aria-checked")).toBe("false");
	});
});
