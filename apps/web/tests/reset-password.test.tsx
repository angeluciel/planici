// SPEC-0012 AC-0012-48 to -54, -56 to -60 (page rows): the "Nova senha" page.
// The real ResetPasswordForm is driven through its UI as a person would. The
// network is faked at the axios transport (forms-harness, plus a "web app cannot
// be reached" failure with no response); password-recovery.ts is not replaced.
// AC-0012-55 (cookies cleared) is in bff-auth-routes.test.ts and the
// proxy rows in password-recovery-proxy.test.ts.
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ResetPasswordForm from "@/app/[lang]/(auth)/reset-password/_components/reset-password-form";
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

const PATH = "/api/auth/password/reset";
const TOKEN = "reset-token-from-the-link";
const PASSWORD = "NovaSenha1!";

const t = translator("pt-BR", "auth.reset-password");
const tv = translator("pt-BR", "validation");
const tCriteria = translator("pt-BR", "auth.register.password-criteria");
const tSecond = translator("pt-BR", "auth.register.steps.second");

const requests = () => callsTo("POST", PATH);
const unreachable = () => {
	throw new Error("UNREACHABLE");
};

beforeEach(() => {
	resetApi();
	stubFetch();
	resetNavigation();
	on("POST", PATH, { status: 204 });
});
afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
});

// ------------------------------------------------------------ the person

const render = (
	token: string | null = TOKEN,
	locale: "pt-BR" | "en-US" = "pt-BR",
) => renderInLocale(locale, <ResetPasswordForm token={token} />);

const passwordField = () =>
	screen.getByLabelText(t("password-label")) as HTMLInputElement;
const confirmField = () =>
	screen.getByLabelText(t("confirm-label")) as HTMLInputElement;
const submitButton = (name = t("submit")) =>
	screen.getByRole("button", { name }) as HTMLButtonElement;

function describedBy(element: HTMLElement) {
	const id = element.getAttribute("aria-describedby");
	return id ? (document.getElementById(id)?.textContent ?? "") : "";
}

function fill(password: string, confirmation = password) {
	fireEvent.change(passwordField(), { target: { value: password } });
	fireEvent.change(confirmField(), { target: { value: confirmation } });
}

function submit(password = PASSWORD, confirmation = password) {
	fill(password, confirmation);
	fireEvent.click(submitButton());
}

/** The criterion's list item: its text and whether it reads met or not met. */
function criterion(key: "min" | "number" | "symbol") {
	const item = screen.getByText(tCriteria(key)).closest("li");
	if (!item) throw new Error(`no list item for ${key}`);
	const text = item.textContent ?? "";
	return {
		met: text.includes(tCriteria("met")),
		notMet: text.includes(tCriteria("not-met")),
	};
}

const heading = (name: string) =>
	screen.findByRole("heading", { level: 1, name });

// ------------------------------------------------------------ ready

describe("ready", () => {
	it("AC-0012-48 shows the title, both fields, the three criteria not met and the submit", () => {
		render();

		expect(
			screen.getByRole("heading", { level: 1, name: t("title") }),
		).toBeTruthy();
		expect(screen.getByText(t("description"))).toBeTruthy();
		expect(passwordField()).toBeTruthy();
		expect(confirmField()).toBeTruthy();
		for (const key of ["min", "number", "symbol"] as const) {
			expect(criterion(key), key).toEqual({ met: false, notMet: true });
		}
		expect(submitButton().disabled).toBe(false);
		expect(requests()).toHaveLength(0);
	});

	it("AC-0012-48 shows the page in en-US", () => {
		const te = translator("en-US", "auth.reset-password");

		render(TOKEN, "en-US");

		expect(
			screen.getByRole("heading", { level: 1, name: te("title") }),
		).toBeTruthy();
		expect(screen.getByLabelText(te("password-label"))).toBeTruthy();
		expect(screen.getByLabelText(te("confirm-label"))).toBeTruthy();
		expect(screen.getByRole("button", { name: te("submit") })).toBeTruthy();
	});

	it("§8 each field has its own show/hide control", () => {
		render();

		const toggles = screen.getAllByRole("button", {
			name: tSecond("show-password"),
		});
		expect(toggles).toHaveLength(2);
		expect(passwordField().type).toBe("password");
		expect(confirmField().type).toBe("password");

		fireEvent.click(toggles[0] as HTMLElement);
		expect(passwordField().type).toBe("text");
		expect(confirmField().type).toBe("password");
		expect(
			screen.getAllByRole("button", { name: tSecond("hide-password") }),
		).toHaveLength(1);

		fireEvent.click(toggles[1] as HTMLElement);
		expect(confirmField().type).toBe("text");
	});
});

// ------------------------------------------------------------ typing, field checks

describe("typing and field checks", () => {
	it("AC-0012-49 marks length and number met and symbol not met for abcdefg1", () => {
		render();

		fireEvent.change(passwordField(), { target: { value: "abcdefg1" } });

		expect(criterion("min")).toEqual({ met: true, notMet: false });
		expect(criterion("number")).toEqual({ met: true, notMet: false });
		expect(criterion("symbol")).toEqual({ met: false, notMet: true });
	});

	it("AC-0012-49 marks a criterion not met again when it stops holding", () => {
		render();
		fireEvent.change(passwordField(), { target: { value: PASSWORD } });
		expect(criterion("symbol").met).toBe(true);

		fireEvent.change(passwordField(), { target: { value: "NovaSenha1" } });

		expect(criterion("symbol")).toEqual({ met: false, notMet: true });
	});

	it("AC-0012-50 shows a mismatch on the confirmation and sends nothing", async () => {
		render();

		submit("NovaSenha1!", "NovaSenha2!");

		await waitFor(() =>
			expect(describedBy(confirmField())).toBe(tv("confirmPassword.mismatch")),
		);
		expect(confirmField().getAttribute("aria-invalid")).toBe("true");
		expect(requests()).toHaveLength(0);
	});

	it("AC-0012-51 shows the first unmet criterion on the new password and sends nothing", async () => {
		render();

		submit("abcdefgh");

		await waitFor(() =>
			expect(describedBy(passwordField())).toBe(tv("password.number")),
		);
		expect(passwordField().getAttribute("aria-invalid")).toBe("true");
		expect(requests()).toHaveLength(0);
	});

	it("AC-0012-51 shows the length error first for a short password", async () => {
		render();

		submit("Curta1!");

		await waitFor(() =>
			expect(describedBy(passwordField())).toBe(tv("password.min")),
		);
		expect(requests()).toHaveLength(0);
	});

	it("AC-0012-51 shows the symbol error for a password without one", async () => {
		render();

		submit("novasenha1");

		await waitFor(() =>
			expect(describedBy(passwordField())).toBe(tv("password.symbol")),
		);
		expect(requests()).toHaveLength(0);
	});

	it("AC-0012-51 shows the length error for an empty new password", async () => {
		render();

		fireEvent.click(submitButton());

		await waitFor(() =>
			expect(describedBy(passwordField())).toBe(tv("password.min")),
		);
		expect(requests()).toHaveLength(0);
	});
});

// ------------------------------------------------------------ saving and outcomes

describe("saving", () => {
	it("AC-0012-52 disables the submit and relabels it while the answer has not arrived", async () => {
		on("POST", PATH, never);
		render();

		submit();

		const saving = await screen.findByRole("button", { name: t("submitting") });
		expect((saving as HTMLButtonElement).disabled).toBe(true);
		expect(requests()).toHaveLength(1);
	});

	it("AC-0012-53 sends the token and the password, never the confirmation", async () => {
		render();

		submit();
		await heading(t("success.title"));

		expect(requests()).toHaveLength(1);
		expect(requests()[0]?.body).toEqual({ token: TOKEN, password: PASSWORD });
	});

	it("AC-0012-53 replaces the form with the success state and a link to sign-in", async () => {
		render();

		submit();

		await heading(t("success.title"));
		expect(screen.getByText(t("success.description"))).toBeTruthy();
		expect(
			screen
				.getByRole("link", { name: t("success.sign-in") })
				.getAttribute("href"),
		).toBe("/pt-BR/login");
		expect(screen.queryByLabelText(t("password-label"))).toBeNull();
		expect(screen.queryByRole("heading", { name: t("title") })).toBeNull();
	});

	it("AC-0012-53 the success state's link opens the en-US sign-in page on the en-US page", async () => {
		const te = translator("en-US", "auth.reset-password");
		render(TOKEN, "en-US");

		fireEvent.change(screen.getByLabelText(te("password-label")), {
			target: { value: PASSWORD },
		});
		fireEvent.change(screen.getByLabelText(te("confirm-label")), {
			target: { value: PASSWORD },
		});
		fireEvent.click(screen.getByRole("button", { name: te("submit") }));

		await screen.findByRole("heading", { name: te("success.title") });
		expect(
			screen
				.getByRole("link", { name: te("success.sign-in") })
				.getAttribute("href"),
		).toBe("/en-US/login");
	});

	it("AC-0012-54 replaces the form with the expired state and a link to ask again", async () => {
		on("POST", PATH, { status: 401, body: { error: "token.expired" } });
		render();

		submit();

		await heading(t("expired.title"));
		expect(screen.getByText(tv("token.expired"))).toBeTruthy();
		expect(
			screen.getByRole("link", { name: t("request-new") }).getAttribute("href"),
		).toBe("/pt-BR/forgot-password");
		expect(screen.queryByLabelText(t("password-label"))).toBeNull();
	});

	it("AC-0012-56 replaces the form with the invalid state for a refused token", async () => {
		on("POST", PATH, { status: 401, body: { error: "token.invalid" } });
		render();

		submit();

		await heading(t("invalid.title"));
		expect(screen.getByText(tv("token.invalid"))).toBeTruthy();
		expect(
			screen.getByRole("link", { name: t("request-new") }).getAttribute("href"),
		).toBe("/pt-BR/forgot-password");
		expect(screen.queryByLabelText(t("password-label"))).toBeNull();
	});

	it("AC-0012-58 shows the rate-limit alert and keeps both fields", async () => {
		on("POST", PATH, { status: 429, body: { error: "code.rate-limited" } });
		render();

		submit();

		expect((await screen.findByRole("alert")).textContent).toContain(
			t("errors.rate-limited"),
		);
		expect(passwordField().value).toBe(PASSWORD);
		expect(confirmField().value).toBe(PASSWORD);
		expect(submitButton().disabled).toBe(false);
	});

	it("AC-0012-59 shows the network alert and keeps both fields", async () => {
		on("POST", PATH, unreachable);
		render();

		submit();

		expect((await screen.findByRole("alert")).textContent).toContain(
			tv("network.unavailable"),
		);
		expect(passwordField().value).toBe(PASSWORD);
		expect(confirmField().value).toBe(PASSWORD);
	});

	it("AC-0012-60 shows the unexpected alert and keeps both fields", async () => {
		on("POST", PATH, { status: 500, body: { error: "unexpected" } });
		render();

		submit();

		expect((await screen.findByRole("alert")).textContent).toContain(
			tv("unexpected"),
		);
		expect(passwordField().value).toBe(PASSWORD);
		expect(confirmField().value).toBe(PASSWORD);
	});

	it.each([
		[422, "password.min"],
		[502, "unexpected"],
		[504, "unexpected"],
	])("P-9 shows the unexpected alert for an answer %i the page does not list, and keeps both fields", async (status, error) => {
		on("POST", PATH, { status, body: { error, field: "password" } });
		render();

		submit();

		expect((await screen.findByRole("alert")).textContent).toContain(
			tv("unexpected"),
		);
		expect(passwordField().value).toBe(PASSWORD);
		expect(confirmField().value).toBe(PASSWORD);
	});

	it("AC-0012-53 a second submit after a rate limit can succeed", async () => {
		on("POST", PATH, { status: 429, body: { error: "code.rate-limited" } });
		render();
		submit();
		await screen.findByRole("alert");

		on("POST", PATH, { status: 204 });
		fireEvent.click(submitButton());

		await heading(t("success.title"));
		expect(requests()).toHaveLength(2);
	});
});

// ------------------------------------------------------------ no token

describe("no token", () => {
	it("AC-0012-57 shows the invalid state at once and sends nothing", () => {
		render(null);

		expect(
			screen.getByRole("heading", { level: 1, name: t("invalid.title") }),
		).toBeTruthy();
		expect(screen.getByText(tv("token.invalid"))).toBeTruthy();
		expect(
			screen.getByRole("link", { name: t("request-new") }).getAttribute("href"),
		).toBe("/pt-BR/forgot-password");
		expect(screen.queryByLabelText(t("password-label"))).toBeNull();
		expect(requests()).toHaveLength(0);
	});

	it("AC-0012-57 shows the invalid state in en-US", () => {
		const te = translator("en-US", "auth.reset-password");

		render(null, "en-US");

		expect(
			screen.getByRole("heading", { level: 1, name: te("invalid.title") }),
		).toBeTruthy();
		expect(
			screen
				.getByRole("link", { name: te("request-new") })
				.getAttribute("href"),
		).toBe("/en-US/forgot-password");
	});
});

// ------------------------------------------------------------ focus

describe("focus on the new heading", () => {
	it("AC-0012-53 §11 Web: focus moves to the success heading", async () => {
		render();
		submit();

		const title = await heading(t("success.title"));

		await waitFor(() => expect(document.activeElement).toBe(title));
	});

	it("AC-0012-54 §11 Web: focus moves to the expired heading", async () => {
		on("POST", PATH, { status: 401, body: { error: "token.expired" } });
		render();
		submit();

		const title = await heading(t("expired.title"));

		await waitFor(() => expect(document.activeElement).toBe(title));
	});

	it("AC-0012-56 §11 Web: focus moves to the invalid heading", async () => {
		on("POST", PATH, { status: 401, body: { error: "token.invalid" } });
		render();
		submit();

		const title = await heading(t("invalid.title"));

		await waitFor(() => expect(document.activeElement).toBe(title));
	});
});
