// SPEC-0012 AC-0012-37 (sign-in row): "Esqueceu sua senha?" on the sign-in form
// opens the forgot-password address in the page's language.
// The navigation Link is replaced by the SPEC-0013 fake that prefixes the page's
// locale (legal-harness), so the href shows where the link leads.
import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LoginForm from "@/app/[lang]/(auth)/login/_components/login-form";
import { renderInLocale, resetNavigation, translator } from "./legal-harness";

vi.mock("next/navigation", async () =>
	(await import("./legal-harness")).navigationMock(),
);
vi.mock("@/i18n/navigation", async () =>
	(await import("./legal-harness")).localeNavigationMock(),
);
vi.mock("@/lib/api/google", () => ({
	GOOGLE_CLIENT_ID: "test-client",
	isGoogleConfigured: true,
	requestGoogleIdToken: async () => ({ ok: false, error: "google.cancelled" }),
}));

beforeEach(() => {
	resetNavigation();
});
afterEach(() => {
	cleanup();
});

describe("sign-in form, forgot-password link", () => {
	it.each([
		["pt-BR" as const, "/pt-BR/forgot-password"],
		["en-US" as const, "/en-US/forgot-password"],
	])("AC-0012-37 the sign-in link opens the forgot-password address in the page's language (%s)", (locale, href) => {
		const label = translator(locale, "auth.login")("forgot");

		renderInLocale(locale, <LoginForm />);

		const link = screen.getByRole("link", { name: label });
		expect(link.getAttribute("href")).toBe(href);
	});
});
