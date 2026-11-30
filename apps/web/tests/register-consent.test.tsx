// SPEC-0013 AC-0013-09 (web row), AC-0013-15, AC-0013-17, AC-0013-18, AC-0013-32:
// the registration flow stamps the current version of both documents on the
// acceptance, shows the acceptance step again, unchecked, with the right message
// after a version refusal, reads the current versions from the API when the
// person accepts again, and keeps everything already given.
//
// The real RegisterFlow is driven through its UI as a person would (e-mail,
// code, password, acceptance, profile; or the Google credential). The network
// is faked at the axios transport (forms-harness); `@/lib/api/legal` and the
// Google script are replaced; LEGAL_VERSIONS is replaced with two DIFFERENT
// "loaded" versions, so a Terms version sent as the Privacy Policy one is caught.
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import RegisterFlow from "@/app/[lang]/(auth)/register/_components/register-flow";
import { callsTo, never, on, resetApi, stubFetch } from "./forms-harness";
import { renderInLocale, resetNavigation, translator } from "./legal-harness";

const { fetchLegalVersions, google } = vi.hoisted(() => ({
	fetchLegalVersions: vi.fn(),
	google: {
		handler: null as null | ((result: { ok: true; idToken: string }) => void),
	},
}));

vi.mock("axios", async (importOriginal) => {
	const mod = await importOriginal<typeof import("axios")>();
	const harness = await import("./forms-harness");
	harness.installAxiosAdapter(mod.default, mod.AxiosError);
	return mod;
});
vi.mock("@planici/schemas", async (importOriginal) => ({
	...(await importOriginal<typeof import("@planici/schemas")>()),
	LEGAL_VERSIONS: { terms: "2026-08-26", privacy: "2026-08-30" },
}));
vi.mock("@/lib/api/legal", () => ({ fetchLegalVersions }));
vi.mock("@/lib/api/google", () => ({
	GOOGLE_CLIENT_ID: "test-client",
	isGoogleConfigured: true,
	renderGoogleSignUpButton: async (
		_element: HTMLElement,
		_locale: string,
		handler: (result: { ok: true; idToken: string }) => void,
	) => {
		google.handler = handler;
		return () => undefined;
	},
	requestGoogleIdToken: async () => ({ ok: false, error: "google.cancelled" }),
}));
vi.mock("@/lib/google-profile", () => ({
	googleProfile: (idToken: string) => ({
		email: "ana@example.com",
		name: "Ana",
		surname: "Souza",
		idToken,
		expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
	}),
}));
vi.mock("next/navigation", async () =>
	(await import("./legal-harness")).navigationMock(),
);
vi.mock("@/i18n/navigation", async () =>
	(await import("./legal-harness")).localeNavigationMock(),
);

// The versions the tab was loaded with (the mocked LEGAL_VERSIONS above) and
// the ones the API reports after a release.
const LOADED = { terms: "2026-08-26", privacy: "2026-08-30" };
const CURRENT = { terms: "2026-12-01", privacy: "2026-12-15" };

const PASSWORD = "s3nha-forte!";
const PROOF = "email-proof-token";
const ID_TOKEN = "google.credential.token";
const USER = {
	id: "0b6f1c1e-6a4e-4b8e-9a51-1f2d3c4b5a69",
	email: "ana@example.com",
	name: "Ana",
	surname: "Souza",
	slug: "ana-souza",
	displayName: "Ana Souza",
	avatarUrl: null,
	emailVerified: true,
};

const tv = translator("pt-BR", "validation");
const tRegister = translator("pt-BR", "auth.register");

const REGISTER_PATH = "/api/auth/register";
const registrations = () => callsTo("POST", REGISTER_PATH);
const consentOf = (index: number) =>
	(registrations()[index]?.body as { consent: Record<string, unknown> })
		.consent;

beforeEach(() => {
	resetApi();
	stubFetch();
	resetNavigation();
	window.sessionStorage.clear();
	google.handler = null;
	fetchLegalVersions.mockReset();
	on("GET", "/api/auth/availability", {
		status: 200,
		body: { available: true },
	});
	on("POST", "/api/auth/email/code", { status: 204 });
	on("POST", "/api/auth/email/verify", {
		status: 200,
		body: { emailVerificationToken: PROOF, expiresIn: 900 },
	});
	on("POST", REGISTER_PATH, { status: 201, body: { ok: true, user: USER } });
});
afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
});

// ------------------------------------------------------------ the person

const press = (name: string | RegExp) =>
	fireEvent.click(screen.getByRole("button", { name }));

const type = (label: string, value: string) =>
	fireEvent.change(screen.getByLabelText(label), { target: { value } });

const acceptCheckbox = () =>
	screen.getByRole("checkbox", { name: /^Li e concordo/ }) as HTMLInputElement;

const acceptButton = () =>
	screen.getByRole("button", { name: "Eu li e concordo" }) as HTMLButtonElement;

/** E-mail sign-up up to the acceptance step. */
async function reachTermsWithEmail() {
	renderInLocale("pt-BR", <RegisterFlow />);
	await screen.findByLabelText("Seu e-mail");
	type("Seu e-mail", "ana@example.com");
	press("Continuar com e-mail");

	await screen.findByLabelText("Código de verificação");
	type("Código de verificação", "123456");

	await screen.findByLabelText("Sua senha");
	type("Sua senha", PASSWORD);
	type("Confirme Sua Senha", PASSWORD);
	press("Continuar");

	await screen.findByRole("checkbox", { name: /^Li e concordo/ });
}

/** Google sign-up up to the acceptance step. */
async function reachTermsWithGoogle() {
	renderInLocale("pt-BR", <RegisterFlow />);
	await waitFor(() => expect(google.handler).not.toBeNull());
	google.handler?.({ ok: true, idToken: ID_TOKEN });

	await screen.findByRole("checkbox", { name: /^Li e concordo/ });
}

const reachTerms = (provider: "e-mail" | "Google") =>
	provider === "e-mail" ? reachTermsWithEmail() : reachTermsWithGoogle();

async function accept() {
	fireEvent.click(acceptCheckbox());
	press("Eu li e concordo");
}

/** From the acceptance step to the profile step, entering the profile. */
async function acceptAndFillProfile() {
	await accept();
	await screen.findByRole("button", { name: "Criar conta" });
	type("Seu nome", "Ana");
	type("Sobrenome", "Souza");
	type("Apelido", "ana-souza");
}

async function submitProfile() {
	press("Criar conta");
}

/** Sign up until the API refuses the acceptance with `error`. */
async function reachRefusal(
	provider: "e-mail" | "Google",
	error: string,
	field: string,
	status = 409,
) {
	on("POST", REGISTER_PATH, { status, body: { error, field } });
	await reachTerms(provider);
	await acceptAndFillProfile();
	await submitProfile();
	await waitFor(() => expect(registrations()).toHaveLength(1));
	await screen.findAllByText(tv(error));
	await waitFor(() => expect(acceptCheckbox().checked).toBe(false));
}

/** After the refusal, the API accepts the next registration. */
function apiAcceptsFromNowOn() {
	on("POST", REGISTER_PATH, { status: 201, body: { ok: true, user: USER } });
}

// ------------------------------------------------------------------ tests

describe("first acceptance", () => {
	it.each([
		"e-mail",
		"Google",
	] as const)("AC-0013-09 a first acceptance sends LEGAL_VERSIONS.terms and LEGAL_VERSIONS.privacy (%s)", async (provider) => {
		await reachTerms(provider);

		await acceptAndFillProfile();
		await submitProfile();

		await waitFor(() => expect(registrations()).toHaveLength(1));
		expect(consentOf(0)).toMatchObject({
			acceptedTerms: true,
			termsVersion: LOADED.terms,
			privacyVersion: LOADED.privacy,
		});
		expect(fetchLegalVersions).not.toHaveBeenCalled();
	});

	it("AC-0013-18 accepting after opening the Terms tab shows the profile step", async () => {
		await reachTermsWithEmail();

		// the Terms page is followed from the step: it opens in another tab
		const link = screen.getByRole("link", { name: /^Termos de Serviço/ });
		expect(link.getAttribute("target")).toBe("_blank");

		await accept();

		expect(
			await screen.findByRole("button", { name: "Criar conta" }),
		).toBeTruthy();
		expect(screen.queryByLabelText("Código de verificação")).toBeNull();
		expect(screen.queryByLabelText("Sua senha")).toBeNull();
	});
});

describe("a version refusal", () => {
	it.each([
		{ error: "terms.outdated", field: "consent.termsVersion", status: 409 },
		{ error: "privacy.outdated", field: "consent.privacyVersion", status: 409 },
		{
			error: "termsVersion.required",
			field: "consent.termsVersion",
			status: 422,
		},
		{
			error: "privacyVersion.required",
			field: "consent.privacyVersion",
			status: 422,
		},
	])("AC-0013-15 after $error shows the acceptance step unchecked with validation.$error", async ({
		error,
		field,
		status,
	}) => {
		on("POST", REGISTER_PATH, { status, body: { error, field } });
		await reachTermsWithEmail();
		await acceptAndFillProfile();

		await submitProfile();

		expect((await screen.findAllByText(tv(error))).length).toBeGreaterThan(0);
		await waitFor(() => expect(acceptCheckbox().checked).toBe(false));
		expect(acceptButton()).toBeTruthy();
		expect(screen.queryByRole("button", { name: "Criar conta" })).toBeNull();
	});
});

describe("accepting again after a refusal", () => {
	it.each([
		{
			provider: "e-mail",
			error: "terms.outdated",
			field: "consent.termsVersion",
		},
		{
			provider: "Google",
			error: "privacy.outdated",
			field: "consent.privacyVersion",
		},
	] as const)("AC-0013-17 accepting again stamps the versions the API reports, not the loaded ones ($provider, $error)", async ({
		provider,
		error,
		field,
	}) => {
		await reachRefusal(provider, error, field);
		expect(consentOf(0)).toMatchObject({
			termsVersion: LOADED.terms,
			privacyVersion: LOADED.privacy,
		});
		fetchLegalVersions.mockResolvedValue(CURRENT);
		apiAcceptsFromNowOn();

		await accept();
		await screen.findByRole("button", { name: "Criar conta" });
		press("Criar conta");

		await waitFor(() => expect(registrations()).toHaveLength(2));
		expect(consentOf(1)).toMatchObject({
			acceptedTerms: true,
			termsVersion: CURRENT.terms,
			privacyVersion: CURRENT.privacy,
		});
		// nothing already given is asked for again
		const first = registrations()[0].body as Record<string, unknown>;
		const second = registrations()[1].body as Record<string, unknown>;
		if (provider === "e-mail") {
			expect(second.password).toBe(PASSWORD);
			expect(second.emailVerificationToken).toBe(PROOF);
		} else {
			expect(second.idToken).toBe(ID_TOKEN);
		}
		expect(second.slug).toBe(first.slug);
		expect(await screen.findByText(tRegister("success.title"))).toBeTruthy();
	});

	it("AC-0013-17 shows the button busy and does not read twice while the current versions are read", async () => {
		await reachRefusal("e-mail", "terms.outdated", "consent.termsVersion");
		fetchLegalVersions.mockReturnValue(never());

		fireEvent.click(acceptCheckbox());
		press("Eu li e concordo");

		await waitFor(() => expect(acceptButton().disabled).toBe(true));
		fireEvent.click(acceptButton());
		expect(fetchLegalVersions).toHaveBeenCalledTimes(1);
		expect(registrations()).toHaveLength(1);
	});

	it("AC-0013-32 a failed read keeps the step and the checkbox and sends nothing", async () => {
		await reachRefusal("e-mail", "terms.outdated", "consent.termsVersion");
		fetchLegalVersions.mockResolvedValue(null);

		fireEvent.click(acceptCheckbox());
		press("Eu li e concordo");

		expect(
			(await screen.findAllByText(tv("unexpected"))).length,
		).toBeGreaterThan(0);
		expect(acceptCheckbox().checked).toBe(true);
		expect(acceptButton().disabled).toBe(false);
		expect(screen.queryByRole("button", { name: "Criar conta" })).toBeNull();
		expect(registrations()).toHaveLength(1);
	});

	it("AC-0013-32 pressing again after a failed read retries the read", async () => {
		await reachRefusal("e-mail", "terms.outdated", "consent.termsVersion");
		fetchLegalVersions.mockResolvedValueOnce(null).mockResolvedValue(CURRENT);
		apiAcceptsFromNowOn();

		fireEvent.click(acceptCheckbox());
		press("Eu li e concordo");
		await screen.findAllByText(tv("unexpected"));
		press("Eu li e concordo");

		expect(
			await screen.findByRole("button", { name: "Criar conta" }),
		).toBeTruthy();
		expect(fetchLegalVersions).toHaveBeenCalledTimes(2);
		press("Criar conta");
		await waitFor(() => expect(registrations()).toHaveLength(2));
		expect(consentOf(1)).toMatchObject({
			termsVersion: CURRENT.terms,
			privacyVersion: CURRENT.privacy,
		});
	});
});
