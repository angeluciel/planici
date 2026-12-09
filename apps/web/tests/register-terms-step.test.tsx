// SPEC-0013 AC-0013-04, AC-0013-05, AC-0013-19: the registration acceptance
// step's two document links keep the registration's language, open in a new
// tab (so the registration tab keeps its step) and carry a screen reader hint.
// `@/i18n/navigation` is replaced by a Link that prefixes the page's locale
// (see legal-harness.tsx for why the real one cannot load under vitest).
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TermsStep } from "@/app/[lang]/(auth)/register/_components/steps/steps";
import { EMPTY_REGISTER_DATA } from "@/types/register";
import { renderInLocale } from "./legal-harness";

vi.mock("@/i18n/navigation", async () =>
	(await import("./legal-harness")).localeNavigationMock(),
);
vi.mock("next/navigation", async () =>
	(await import("./legal-harness")).navigationMock(),
);

afterEach(cleanup);

function renderStep(locale: "pt-BR" | "en-US") {
	const onNext = vi.fn();
	const onBack = vi.fn();
	renderInLocale(
		locale,
		<TermsStep
			defaultValues={EMPTY_REGISTER_DATA}
			onNext={onNext}
			onBack={onBack}
			isFirst={false}
			isLast={false}
			isSubmitting={false}
		/>,
	);
	return { onNext, onBack };
}

const LINKS = [
	{
		registration: "/pt-BR/register",
		locale: "pt-BR",
		link: "Termos de Serviço",
		hint: "(abre em nova aba)",
		destination: "/pt-BR/terms",
	},
	{
		registration: "/pt-BR/register",
		locale: "pt-BR",
		link: "Política de Privacidade",
		hint: "(abre em nova aba)",
		destination: "/pt-BR/privacy",
	},
	{
		registration: "/en-US/register",
		locale: "en-US",
		link: "Terms of Service",
		hint: "(opens in a new tab)",
		destination: "/en-US/terms",
	},
	{
		registration: "/en-US/register",
		locale: "en-US",
		link: "Privacy Policy",
		hint: "(opens in a new tab)",
		destination: "/en-US/privacy",
	},
] as const;

describe("acceptance step document links", () => {
	it.each(
		LINKS,
	)("AC-0013-04 links each document in the registration's language ($registration, $link)", ({
		locale,
		link,
		destination,
	}) => {
		renderStep(locale);

		const anchor = screen.getByRole("link", { name: new RegExp(`^${link}`) });

		expect(anchor.getAttribute("href")).toBe(destination);
	});

	it.each(
		LINKS,
	)("AC-0013-05 opens the document in a new tab, without opener access ($registration, $link)", ({
		locale,
		link,
	}) => {
		const { onNext, onBack } = renderStep(locale);

		const anchor = screen.getByRole("link", { name: new RegExp(`^${link}`) });

		expect(anchor.getAttribute("target")).toBe("_blank");
		expect(anchor.getAttribute("rel")?.split(/\s+/)).toEqual(
			expect.arrayContaining(["noopener", "noreferrer"]),
		);
		expect(onNext).not.toHaveBeenCalled();
		expect(onBack).not.toHaveBeenCalled();
	});

	it.each(
		LINKS,
	)("AC-0013-19 names each link with the new-tab hint ($registration, $link)", ({
		locale,
		link,
		hint,
	}) => {
		renderStep(locale);

		const escaped = hint.replace(/[()]/g, "\\$&");

		expect(
			screen.getByRole("link", {
				name: new RegExp(`^${link}\\s*${escaped}$`),
			}),
		).toBeTruthy();
	});
});
