// SPEC-0013 AC-0013-06: the cookie banner's Privacy Policy link reaches the
// policy page in the page's language, in the same tab, and the banner stays
// until the visitor makes a choice.
// `@/i18n/navigation` is replaced by a Link that prefixes the page's locale
// (see legal-harness.tsx for why the real one cannot load under vitest).
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ConsentProvider } from "@/components/consent/consent-provider";
import { CookieBanner } from "@/components/consent/cookie-banner";
import { renderInLocale, translator } from "./legal-harness";

vi.mock("@/i18n/navigation", async () =>
	(await import("./legal-harness")).localeNavigationMock(),
);
vi.mock("next/navigation", async () =>
	(await import("./legal-harness")).navigationMock(),
);

afterEach(cleanup);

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
