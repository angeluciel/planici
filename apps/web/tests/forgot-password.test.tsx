// SPEC-0012 AC-0012-37 (page row), -38 to -46, -65 to -70: the "Esqueci minha
// senha" page. The real ForgotPasswordForm is driven through its UI as a person
// would. The network is faked at the axios transport (forms-harness, plus a
// "web app cannot be reached" failure with no response); password-recovery.ts is
// not replaced. The 60-second wait runs on fake timers that also follow real
// time (shouldAdvanceTime), so waitFor/findBy keep working.
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ForgotPasswordForm from "@/app/[lang]/(auth)/forgot-password/_components/forgot-password-form";
import { callsTo, never, on, resetApi, stubFetch } from "./forms-harness";
import { renderInLocale, resetNavigation, translator } from "./legal-harness";

vi.mock("axios", async (importOriginal) => {
	const mod = await importOriginal<typeof import("axios")>();
	const harness = await import("./forms-harness");
	harness.installAxiosAdapter(mod.default, mod.AxiosError);
	const target = mod.default as unknown as {
		defaults: { adapter: (config: unknown) => Promise<unknown> };
	};
	const inner = target.defaults.adapter;
	// A handler that throws UNREACHABLE becomes a transport failure with no response.
	target.defaults.adapter = async (config) => {
		try {
			return await inner(config);
		} catch (error) {
			if (error instanceof Error && error.message === "UNREACHABLE") {
				throw new mod.AxiosError(
					"Network Error",
					"ERR_NETWORK",
					config as never,
				);
			}
			throw error;
		}
	};
	return mod;
});
vi.mock("next/navigation", async () =>
	(await import("./legal-harness")).navigationMock(),
);
vi.mock("@/i18n/navigation", async () =>
	(await import("./legal-harness")).localeNavigationMock(),
);

const PATH = "/api/auth/password/forgot";
const ADDRESS = "ana@example.com";
const UNKNOWN_ADDRESS = "ninguem@example.com";

const t = translator("pt-BR", "auth.forgot-password");
const tc = translator("pt-BR", "common");
const tv = translator("pt-BR", "validation");

const requests = () => callsTo("POST", PATH);
const unreachable = () => {
	throw new Error("UNREACHABLE");
};

beforeEach(() => {
	vi.useFakeTimers({
		toFake: [
			"setTimeout",
			"clearTimeout",
			"setInterval",
			"clearInterval",
			"Date",
		],
		shouldAdvanceTime: true,
	});
	resetApi();
	stubFetch();
	resetNavigation();
	on("POST", PATH, { status: 202 });
});
afterEach(() => {
	cleanup();
	vi.useRealTimers();
	vi.unstubAllGlobals();
});

// ------------------------------------------------------------ the person

const emailField = (label = tc("inputs.email.label")) =>
	screen.getByLabelText(label) as HTMLInputElement;

const button = (name: string) =>
	screen.getByRole("button", { name }) as HTMLButtonElement;

function describedBy(element: HTMLElement) {
	const id = element.getAttribute("aria-describedby");
	return id ? (document.getElementById(id)?.textContent ?? "") : "";
}

function submit(address: string) {
	fireEvent.change(emailField(), { target: { value: address } });
	fireEvent.click(button(t("submit")));
}

async function reachSent(address = ADDRESS) {
	renderInLocale("pt-BR", <ForgotPasswordForm />);
	submit(address);
	await screen.findByRole("heading", { name: t("sent.title") });
}

async function pass(seconds: number) {
	await act(async () => {
		await vi.advanceTimersByTimeAsync(seconds * 1000);
	});
}

/** The sent state, left alone for more than 60 seconds. */
async function reachResendable(address = ADDRESS) {
	await reachSent(address);
	await pass(61);
	await waitFor(() => expect(button(t("sent.resend")).disabled).toBe(false));
}

const namesAddress = (address = ADDRESS) =>
	screen.getByText(t("sent.description", { email: address }));

// ------------------------------------------------------------ ready

describe("ready", () => {
	it.each([
		"pt-BR" as const,
		"en-US" as const,
	])("AC-0012-37 shows the title, the description, an e-mail field, the submit and a way back (%s)", (locale) => {
		const tl = translator(locale, "auth.forgot-password");
		const tlc = translator(locale, "common");

		renderInLocale(locale, <ForgotPasswordForm />);

		expect(
			screen.getByRole("heading", { level: 1, name: tl("title") }),
		).toBeTruthy();
		expect(screen.getByText(tl("description"))).toBeTruthy();
		expect(screen.getByLabelText(tlc("inputs.email.label"))).toBeTruthy();
		expect(screen.getByRole("button", { name: tl("submit") })).toBeTruthy();
		expect(
			screen
				.getByRole("link", { name: tl("back-to-login") })
				.getAttribute("href"),
		).toBe(`/${locale}/login`);
	});
});

// ------------------------------------------------------------ field checks

describe("field checks", () => {
	it("AC-0012-38 shows a field error for a malformed e-mail and sends nothing", async () => {
		renderInLocale("pt-BR", <ForgotPasswordForm />);

		submit("ana@");

		await waitFor(() =>
			expect(describedBy(emailField())).toBe(tv("email.invalid")),
		);
		expect(emailField().getAttribute("aria-invalid")).toBe("true");
		expect(requests()).toHaveLength(0);
	});

	it("AC-0012-39 shows a field error for an empty e-mail and sends nothing", async () => {
		renderInLocale("pt-BR", <ForgotPasswordForm />);

		fireEvent.click(button(t("submit")));

		await waitFor(() =>
			expect(describedBy(emailField())).toBe(tv("email.required")),
		);
		expect(emailField().getAttribute("aria-invalid")).toBe("true");
		expect(requests()).toHaveLength(0);
	});
});

// ------------------------------------------------------------ first request

describe("first request", () => {
	it("AC-0012-40 disables the submit and relabels it while the answer has not arrived", async () => {
		on("POST", PATH, never);
		renderInLocale("pt-BR", <ForgotPasswordForm />);

		submit(ADDRESS);

		const sending = await screen.findByRole("button", {
			name: t("submitting"),
		});
		expect((sending as HTMLButtonElement).disabled).toBe(true);
		expect(requests()).toHaveLength(1);
	});

	it("AC-0012-41 replaces the form with the sent state naming the address", async () => {
		await reachSent();

		expect(namesAddress()).toBeTruthy();
		expect(screen.queryByLabelText(tc("inputs.email.label"))).toBeNull();
		expect(screen.queryByRole("heading", { name: t("title") })).toBeNull();
		expect(requests()).toHaveLength(1);
	});

	it("AC-0012-42 shows the same sent state for an address without an account", async () => {
		// The API answers 202 for every address (AC-0012-03); the page cannot tell them apart.
		await reachSent(UNKNOWN_ADDRESS);

		expect(namesAddress(UNKNOWN_ADDRESS)).toBeTruthy();
		expect(screen.getByRole("heading", { name: t("sent.title") })).toBeTruthy();
		expect(screen.queryByRole("alert")).toBeNull();
	});

	it("AC-0012-65 sends the address with the page's language (pt-BR)", async () => {
		await reachSent();

		expect(requests()[0]?.body).toEqual({ email: ADDRESS, locale: "pt-BR" });
	});

	it("AC-0012-65 sends the address with the page's language (en-US)", async () => {
		const te = translator("en-US", "auth.forgot-password");
		const tec = translator("en-US", "common");
		renderInLocale("en-US", <ForgotPasswordForm />);

		fireEvent.change(screen.getByLabelText(tec("inputs.email.label")), {
			target: { value: ADDRESS },
		});
		fireEvent.click(screen.getByRole("button", { name: te("submit") }));
		await screen.findByRole("heading", { name: te("sent.title") });

		expect(requests()).toHaveLength(1);
		expect(requests()[0]?.body).toEqual({ email: ADDRESS, locale: "en-US" });
	});

	it("AC-0012-44 shows the rate-limit alert and keeps the address", async () => {
		on("POST", PATH, { status: 429, body: { error: "code.rate-limited" } });
		renderInLocale("pt-BR", <ForgotPasswordForm />);

		submit(ADDRESS);

		expect((await screen.findByRole("alert")).textContent).toContain(
			t("errors.rate-limited"),
		);
		expect(emailField().value).toBe(ADDRESS);
		expect(screen.queryByRole("heading", { name: t("sent.title") })).toBeNull();
	});

	it("AC-0012-45 shows the network alert and keeps the address", async () => {
		on("POST", PATH, unreachable);
		renderInLocale("pt-BR", <ForgotPasswordForm />);

		submit(ADDRESS);

		expect((await screen.findByRole("alert")).textContent).toContain(
			tv("network.unavailable"),
		);
		expect(emailField().value).toBe(ADDRESS);
		expect(screen.queryByRole("heading", { name: t("sent.title") })).toBeNull();
	});

	it("AC-0012-46 shows the unexpected alert and keeps the address", async () => {
		on("POST", PATH, { status: 500, body: { error: "unexpected" } });
		renderInLocale("pt-BR", <ForgotPasswordForm />);

		submit(ADDRESS);

		expect((await screen.findByRole("alert")).textContent).toContain(
			tv("unexpected"),
		);
		expect(emailField().value).toBe(ADDRESS);
		expect(screen.queryByRole("heading", { name: t("sent.title") })).toBeNull();
	});

	it.each([
		[502, "unexpected"],
		[504, "unexpected"],
		[422, "email.invalid"],
	])("P-9 shows the unexpected alert for an answer %i the page does not list, and keeps the address", async (status, error) => {
		on("POST", PATH, { status, body: { error } });
		renderInLocale("pt-BR", <ForgotPasswordForm />);

		submit(ADDRESS);

		expect((await screen.findByRole("alert")).textContent).toContain(
			tv("unexpected"),
		);
		expect(emailField().value).toBe(ADDRESS);
	});

	it("AC-0012-37 §11 Web: after the sent state appears, focus is on its heading", async () => {
		await reachSent();

		expect(document.activeElement).toBe(
			screen.getByRole("heading", { name: t("sent.title") }),
		);
	});
});

// ------------------------------------------------------------ sent state

describe("sent state, resend", () => {
	it("AC-0012-66 counts down and sends nothing while waiting", async () => {
		await reachSent();
		expect(button(t("sent.resend-wait", { seconds: 60 })).disabled).toBe(true);

		await pass(20);

		const waiting = button(t("sent.resend-wait", { seconds: 40 }));
		expect(waiting.disabled).toBe(true);
		fireEvent.click(waiting);
		await pass(1);
		expect(requests()).toHaveLength(1);
	});

	it("AC-0012-43 sends again after 60 seconds and shows the sent state again", async () => {
		await reachResendable();

		fireEvent.click(button(t("sent.resend")));

		await waitFor(() => expect(requests()).toHaveLength(2));
		expect(requests()[1]?.body).toEqual({ email: ADDRESS, locale: "pt-BR" });
		await waitFor(() =>
			expect(button(t("sent.resend-wait", { seconds: 60 })).disabled).toBe(
				true,
			),
		);
		expect(screen.getByRole("heading", { name: t("sent.title") })).toBeTruthy();
		expect(namesAddress()).toBeTruthy();
	});

	it("AC-0012-67 disables the resend and relabels it while it waits for an answer", async () => {
		await reachResendable();
		on("POST", PATH, never);

		fireEvent.click(button(t("sent.resend")));

		const resending = await screen.findByRole("button", {
			name: t("submitting"),
		});
		expect((resending as HTMLButtonElement).disabled).toBe(true);
		expect(namesAddress()).toBeTruthy();
	});

	it("AC-0012-68 shows the rate-limit alert after a refused resend and offers it again", async () => {
		await reachResendable();
		on("POST", PATH, { status: 429, body: { error: "code.rate-limited" } });

		fireEvent.click(button(t("sent.resend")));

		expect((await screen.findByRole("alert")).textContent).toContain(
			t("errors.rate-limited"),
		);
		expect(namesAddress()).toBeTruthy();
		const again = button(t("sent.resend"));
		expect(again.disabled).toBe(false);
	});

	it("AC-0012-69 shows the network alert after an unanswered resend", async () => {
		await reachResendable();
		on("POST", PATH, unreachable);

		fireEvent.click(button(t("sent.resend")));

		expect((await screen.findByRole("alert")).textContent).toContain(
			tv("network.unavailable"),
		);
		expect(namesAddress()).toBeTruthy();
		expect(button(t("sent.resend")).disabled).toBe(false);
	});

	it("AC-0012-70 shows the unexpected alert after a failed resend", async () => {
		await reachResendable();
		on("POST", PATH, { status: 500, body: { error: "unexpected" } });

		fireEvent.click(button(t("sent.resend")));

		expect((await screen.findByRole("alert")).textContent).toContain(
			tv("unexpected"),
		);
		expect(namesAddress()).toBeTruthy();
		expect(button(t("sent.resend")).disabled).toBe(false);
	});

	it("AC-0012-68 a refused resend starts no new wait: only a 202 does", async () => {
		await reachResendable();
		on("POST", PATH, { status: 429, body: { error: "code.rate-limited" } });
		fireEvent.click(button(t("sent.resend")));
		await screen.findByRole("alert");

		await pass(5);

		expect(button(t("sent.resend")).disabled).toBe(false);
		expect(screen.queryByRole("button", { name: /^Aguarde/ })).toBeNull();
	});

	it("AC-0012-41 the sent state keeps a way back to sign-in", async () => {
		await reachSent();

		expect(
			screen
				.getByRole("link", { name: t("back-to-login") })
				.getAttribute("href"),
		).toBe("/pt-BR/login");
	});
});
