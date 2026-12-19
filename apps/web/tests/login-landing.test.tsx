// SPEC-0011 AC-0011-06, -115 (R20): where a completed sign-in lands. The page
// is the sign-in form with the real messages; the BFF is faked at fetch. The
// session user is the Profile (§7 as amended in 1.2), so the sign-in itself
// carries the preferred language and puts the Profile in the profile store: the
// pages that follow need no second read of GET /api/auth/me.
import { getMessages } from "@planici/i18n";
import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LoginForm from "@/app/[lang]/(auth)/login/_components/login-form";
import {
	type Backend,
	backend,
	callsTo,
	type Locale,
	landedOn,
	on,
	profileOf,
	resetApi,
	resetShell,
	routeState,
	rowText,
	serveProfile,
	settle,
	stubFetch,
} from "./profile-server";

vi.mock("axios", async (importOriginal) => {
	const mod = await importOriginal<typeof import("axios")>();
	const harness = await import("./forms-harness");
	harness.installAxiosAdapter(mod.default, mod.AxiosError);
	return mod;
});
vi.mock("@/i18n/navigation", async () =>
	(await import("./forms-harness")).i18nNavigationMock(),
);
vi.mock("next/navigation", async () =>
	(await import("./forms-harness")).nextNavigationMock(),
);
vi.mock("@/lib/api/google", () => ({
	GOOGLE_CLIENT_ID: "test-client",
	isGoogleConfigured: true,
	requestGoogleIdToken: async () => ({ ok: false, error: "google.cancelled" }),
}));

const SESSION = ["POST", "/api/auth/session"] as const;
let server: Backend;

beforeEach(() => {
	resetApi();
	stubFetch();
	server = backend();
	serveProfile(server);
});
afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
	resetShell();
});

function signsIn(language: "pt-BR" | "en-US" | null) {
	server.profile = profileOf({ preferences: { language } });
	on(...SESSION, { status: 200, body: { ok: true, user: server.profile } });
}

async function signInFrom(locale: Locale, next: string | null) {
	routeState.params = { lang: locale };
	routeState.pathname = "/login";
	routeState.search = next === null ? "" : `next=${encodeURIComponent(next)}`;
	render(
		<NextIntlClientProvider locale={locale} messages={getMessages(locale)}>
			<LoginForm />
		</NextIntlClientProvider>,
	);
	const email = locale === "pt-BR" ? "Seu e-mail" : "Your e-mail";
	const password = locale === "pt-BR" ? "Sua senha" : "Your password";
	const submit = locale === "pt-BR" ? "Entrar" : "Sign in";
	fireEvent.change(screen.getByLabelText(email), {
		target: { value: "ana@example.com" },
	});
	fireEvent.change(screen.getByLabelText(password), {
		target: { value: "Senha#2026" },
	});
	fireEvent.click(screen.getByRole("button", { name: submit }));
	await waitFor(() => expect(callsTo(...SESSION)).toHaveLength(1));
}

describe("sign-in landing", () => {
	it("AC-0011-06 returns to next=/@me after sign-in", async () => {
		signsIn(null);

		await signInFrom("pt-BR", "/@me");

		await waitFor(() => expect(landedOn("pt-BR")).toBe("/pt-BR/@me"));
	});

	it("AC-0011-06 the profile it returns to shows with no second read of the profile", async () => {
		signsIn(null);
		await signInFrom("pt-BR", "/@me");
		await waitFor(() => expect(landedOn("pt-BR")).toBe("/pt-BR/@me"));
		cleanup();

		const { renderProfile } = await import("./profile-harness");
		renderProfile();

		await waitFor(() => expect(rowText("Nome")).toContain("Ana"));
		expect(callsTo("GET", "/api/auth/me")).toHaveLength(0);
	});

	it.each([
		{ next: null, landing: "/en-US/orgs" },
		{ next: "/@me", landing: "/en-US/@me" },
	])("AC-0011-115 sign-in opens in the preferred language (next $next)", async ({
		next,
		landing,
	}) => {
		signsIn("en-US");

		await signInFrom("pt-BR", next);

		await waitFor(() => expect(landedOn("pt-BR")).toBe(landing));
	});

	it.each([
		{ page: "pt-BR" as const, landing: "/pt-BR/orgs" },
		{ page: "en-US" as const, landing: "/en-US/orgs" },
	])("AC-0011-115 with no preferred language, sign-in stays in the page's language ($page)", async ({
		page,
		landing,
	}) => {
		signsIn(null);

		await signInFrom(page, null);

		await waitFor(() => expect(landedOn(page)).toBe(landing));
	});

	it("AC-0011-115 a refused sign-in goes nowhere", async () => {
		server.profile = profileOf({ preferences: { language: "en-US" } });
		on(...SESSION, { status: 401, body: { error: "credentials.invalid" } });

		await signInFrom("pt-BR", "/@me");

		await settle();
		expect(landedOn("pt-BR")).toBeNull();
	});
});
