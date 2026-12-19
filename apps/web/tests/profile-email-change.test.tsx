// SPEC-0011 AC-0011-54 to -58, -60, -61, -75 to -79, -93 to -95, -97, -102 to
// -104: the dialogs "Trocar e-mail" and "Confirme o novo e-mail". Network and
// DOM contract: profile-harness. Tests that read the clock (countdown, expiry)
// fake every timer and move it themselves; the others run on real timers.
import { cleanup, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	codeSent,
	codeWrong,
	intro,
	locked,
	PT,
	resendIn,
	resendNow,
	resentToast,
} from "./profile-copy";
import {
	advance,
	type Backend,
	backend,
	before,
	buttonNamed,
	callsTo,
	changeField,
	click,
	dialogClosed,
	fieldValue,
	hasText,
	isDisabled,
	navigatedTo,
	networkDown,
	never,
	noToast,
	on,
	openRow,
	type Reply,
	releaseClock,
	renderProfile,
	resetApi,
	resetShell,
	rowText,
	serveProfile,
	stubFetch,
	tValidation,
	unexpected,
	until,
	useClock,
} from "./profile-harness";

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

const CODE = ["POST", "/api/auth/me/email/code"] as const;
const CONFIRM = ["POST", "/api/auth/me/email"] as const;
const NEW_EMAIL = "ana.lima@example.com";
const PASSWORD = "Senha#2026";
const TITLE = PT["profile.email.changeTitle"];
const CODE_TITLE = PT["profile.email.codeTitle"];

let server: Backend;
let clocked = false;

beforeEach(() => {
	resetApi();
	stubFetch();
	server = backend();
	serveProfile(server);
	clocked = false;
});
afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
	resetShell();
	if (clocked) releaseClock();
});

// real timers: waitFor; fake timers: `until`, which lets promises settle
const eventually = <T,>(check: () => T): Promise<T> =>
	clocked ? until(check) : waitFor(check);

const shows = (text: string) =>
	eventually(() => {
		if (!hasText(text)) throw new Error(`no text: ${text}`);
	});

const dialog = (name: string) =>
	eventually(() => screen.getByRole("dialog", { name }));

async function openDialog() {
	renderProfile();
	await eventually(() => {
		if (!rowText("E-mail").includes("ana@example.com"))
			throw new Error("loading");
	});
	openRow("E-mail");
	return dialog(TITLE);
}

const fill = (email = NEW_EMAIL, password = PASSWORD) => {
	changeField(PT["profile.email.new"], email);
	changeField(PT["profile.email.currentPassword"], password);
};

async function reachCodeStep(email = NEW_EMAIL) {
	await openDialog();
	fill(email);
	click(PT["profile.email.sendCode"]);
	return dialog(CODE_TITLE);
}

const sendCode = () => click(PT["profile.email.sendCode"]);
const confirm = (code: string) => {
	changeField(PT["profile.email.code"], code);
	click(PT["profile.email.confirm"]);
};
const codeMessage = (text: string) => shows(text);

describe("Trocar e-mail", () => {
	it("AC-0011-54 Trocar e-mail opens with the current address", async () => {
		const opened = await openDialog();

		expect(hasText(intro("ana@example.com"))).toBe(true);
		expect(
			hasText("Vamos mandar um código de 6 dígitos para esse endereço."),
		).toBe(true);
		expect(hasText("Para confirmar que é você.")).toBe(true);
		expect(
			opened.contains(screen.getByLabelText(PT["profile.email.new"])),
		).toBe(true);
		expect(
			opened.contains(
				screen.getByLabelText(PT["profile.email.currentPassword"]),
			),
		).toBe(true);
		expect(buttonNamed(PT["profile.email.cancel"])).toBeTruthy();
		expect(buttonNamed(PT["profile.email.sendCode"])).toBeTruthy();
		expect(callsTo(...CODE)).toHaveLength(0);
	});

	it("AC-0011-55 code step after Enviar código", async () => {
		await reachCodeStep();

		expect(hasText(codeSent(NEW_EMAIL))).toBe(true);
		expect(screen.getByLabelText(PT["profile.email.code"])).toBeTruthy();
		expect(buttonNamed(PT["profile.email.back"])).toBeTruthy();
		expect(buttonNamed(PT["profile.email.confirm"])).toBeTruthy();
		expect(callsTo(...CODE)).toHaveLength(1);
		expect(callsTo(...CODE)[0]?.body).toMatchObject({
			email: NEW_EMAIL,
			currentPassword: PASSWORD,
			locale: "pt-BR",
		});
		expect(rowText("E-mail")).toContain("ana@example.com");
	});

	it("AC-0011-57 confirm closes and updates the row", async () => {
		await reachCodeStep();

		confirm(server.code);

		await dialogClosed();
		await shows(PT["profile.email.changedToast"]);
		await waitFor(() => expect(rowText("E-mail")).toContain(NEW_EMAIL));
		expect(callsTo(...CONFIRM)[0]?.body).toEqual({
			email: NEW_EMAIL,
			code: server.code,
		});
	});

	it("AC-0011-58 wrong password under Senha atual", async () => {
		await openDialog();
		on(...CODE, {
			status: 400,
			body: { error: "currentPassword.invalid", field: "currentPassword" },
		});
		fill(NEW_EMAIL, "Errada#2026");

		sendCode();

		await shows(PT["profile.validation.passwordWrong"]);
		const message = screen.getByText(PT["profile.validation.passwordWrong"]);
		expect(
			before(
				screen.getByLabelText(PT["profile.email.currentPassword"]),
				message,
			),
		).toBe(true);
		expect(screen.getByRole("dialog", { name: TITLE })).toBeTruthy();
		expect(navigatedTo()).toEqual([]);
		expect(noToast()).toBe(true);
	});

	it("AC-0011-61 Fechar keeps the e-mail", async () => {
		await reachCodeStep();

		click(/^Fechar/);

		await dialogClosed();
		expect(rowText("E-mail")).toContain("ana@example.com");
		expect(callsTo(...CONFIRM)).toHaveLength(0);
		expect(server.profile.email).toBe("ana@example.com");
	});

	it("AC-0011-61 Cancelar closes the first step without sending a code", async () => {
		await openDialog();
		fill();

		click(PT["profile.email.cancel"]);

		await dialogClosed();
		expect(rowText("E-mail")).toContain("ana@example.com");
		expect(callsTo(...CODE)).toHaveLength(0);
	});

	it.each([
		{
			case: "email.taken",
			reply: { status: 409, body: { error: "email.taken", field: "email" } },
			field: PT["profile.email.new"],
			text: PT["profile.validation.emailTaken"],
		},
		{
			case: "email.unchanged",
			reply: {
				status: 400,
				body: { error: "email.unchanged", field: "email" },
			},
			field: PT["profile.email.new"],
			text: "Este já é o seu e-mail.",
		},
		{
			case: "account.no-password",
			reply: {
				status: 409,
				body: { error: "account.no-password", field: "currentPassword" },
			},
			field: PT["profile.email.currentPassword"],
			text: tValidation("account.no-password"),
		},
	])("AC-0011-102 a refusal ($case) shows under its field, with no toast", async ({
		reply,
		field,
		text,
	}) => {
		await openDialog();
		on(...CODE, reply as Reply);
		fill();

		sendCode();

		await shows(text);
		expect(before(screen.getByLabelText(field), screen.getByText(text))).toBe(
			true,
		);
		expect(noToast()).toBe(true);
		expect(screen.getByRole("dialog", { name: TITLE })).toBeTruthy();
	});

	it("AC-0011-102 email.required under Novo e-mail", async () => {
		await openDialog();
		changeField(PT["profile.email.currentPassword"], PASSWORD);

		sendCode();

		await shows(tValidation("email.required"));
		expect(
			before(
				screen.getByLabelText(PT["profile.email.new"]),
				screen.getByText(tValidation("email.required")),
			),
		).toBe(true);
		expect(callsTo(...CODE)).toHaveLength(0);
	});

	it("AC-0011-102 a malformed e-mail and a missing password are refused before sending", async () => {
		await openDialog();
		changeField(PT["profile.email.new"], "ana.lima");

		sendCode();

		await shows(tValidation("email.invalid"));
		await shows(PT["validation.currentPassword.required"]);
		expect(callsTo(...CODE)).toHaveLength(0);
	});

	it("AC-0011-76 busy buttons: e-mail form", async () => {
		await openDialog();
		on(...CODE, never);
		fill();

		sendCode();

		const busy = await screen.findByRole("button", {
			name: PT["profile.email.sending"],
		});
		expect(isDisabled(busy)).toBe(true);
	});

	it("AC-0011-76 busy buttons: code step", async () => {
		await reachCodeStep();
		on(...CONFIRM, never);

		confirm("482913");

		const busy = await screen.findByRole("button", {
			name: PT["profile.email.confirming"],
		});
		expect(isDisabled(busy)).toBe(true);
	});

	it.each([
		{
			failure: "the request fails with 500",
			key: "unexpected",
			script: unexpected as Reply | (() => never),
		},
		{
			failure: "the server cannot be reached",
			key: "network.unavailable",
			script: networkDown,
		},
	])("AC-0011-77 failure toasts, e-mail form ($failure)", async ({
		key,
		script,
	}) => {
		await openDialog();
		on(...CODE, script);
		fill();

		sendCode();

		await shows(tValidation(key));
		expect(screen.getByRole("dialog", { name: TITLE })).toBeTruthy();
		expect(fieldValue(PT["profile.email.new"])).toBe(NEW_EMAIL);
		expect(fieldValue(PT["profile.email.currentPassword"])).toBe(PASSWORD);
	});

	it.each([
		{
			failure: "the confirmation fails with 500",
			key: "unexpected",
			script: unexpected as Reply | (() => never),
		},
		{
			failure: "the server cannot be reached",
			key: "network.unavailable",
			script: networkDown,
		},
	])("AC-0011-77 failure toasts, code step ($failure)", async ({
		key,
		script,
	}) => {
		await reachCodeStep();
		on(...CONFIRM, script);

		confirm("482913");

		await shows(tValidation(key));
		expect(screen.getByRole("dialog", { name: CODE_TITLE })).toBeTruthy();
		expect(fieldValue(PT["profile.email.code"])).toBe("482913");
	});

	it("AC-0011-78 locked message with minutes", async () => {
		await openDialog();
		on(...CODE, {
			status: 429,
			body: { error: "account.locked", retryAfterMinutes: 15 },
		});
		fill();

		sendCode();

		await shows(locked(15));
		const message = screen.getByText(locked(15));
		expect(
			before(
				screen.getByLabelText(PT["profile.email.currentPassword"]),
				message,
			),
		).toBe(true);
		expect(before(message, buttonNamed(PT["profile.email.sendCode"]))).toBe(
			true,
		);
		expect(noToast()).toBe(true);
		expect(fieldValue(PT["profile.email.new"])).toBe(NEW_EMAIL);
		expect(navigatedTo()).toEqual([]);
	});

	it("AC-0011-93 Voltar keeps the values", async () => {
		await reachCodeStep();

		click(PT["profile.email.back"]);

		await dialog(TITLE);
		expect(fieldValue(PT["profile.email.new"])).toBe(NEW_EMAIL);
		expect(fieldValue(PT["profile.email.currentPassword"])).toBe(PASSWORD);
		expect(callsTo(...CONFIRM)).toHaveLength(0);
	});

	it("AC-0011-75 email.taken toast on confirm", async () => {
		await reachCodeStep("nova@example.com");
		on(...CONFIRM, {
			status: 409,
			body: { error: "email.taken", field: "email" },
		});

		confirm(server.code);

		await shows(PT["profile.validation.emailTaken"]);
		expect(screen.getByRole("dialog", { name: CODE_TITLE })).toBeTruthy();
		expect(rowText("E-mail")).toContain("ana@example.com");
	});
});

describe("Confirme o novo e-mail, the code", () => {
	it("AC-0011-60 wrong code with 4 attempts left", async () => {
		await reachCodeStep();

		confirm("000000");

		await codeMessage(codeWrong(4));
		expect(
			before(
				screen.getByLabelText(PT["profile.email.code"]),
				screen.getByText(codeWrong(4)),
			),
		).toBe(true);
		expect(rowText("E-mail")).toContain("ana@example.com");
		expect(screen.getByRole("dialog", { name: CODE_TITLE })).toBeTruthy();
	});

	it("AC-0011-94 1 attempt left", async () => {
		await reachCodeStep();
		for (const [i, wrong] of ["111111", "222222", "333333"].entries()) {
			confirm(wrong);
			await codeMessage(codeWrong(4 - i));
		}

		confirm("000000");

		await codeMessage(codeWrong(1));
	});

	it.each([
		{ typed: "", key: tValidation("code.required"), name: "nothing" },
		{ typed: "482", key: tValidation("code.length"), name: "482" },
	])("AC-0011-103 code format messages ($name)", async ({ typed, key }) => {
		await reachCodeStep();

		if (typed) changeField(PT["profile.email.code"], typed);
		click(PT["profile.email.confirm"]);

		await shows(key);
		expect(
			before(
				screen.getByLabelText(PT["profile.email.code"]),
				screen.getByText(key),
			),
		).toBe(true);
		expect(callsTo(...CONFIRM)).toHaveLength(0);
	});
});

describe("Confirme o novo e-mail, the clock", () => {
	beforeEach(() => {
		useClock();
		clocked = true;
	});

	it("AC-0011-56 countdown", async () => {
		await reachCodeStep();

		await advance(15_000);

		await shows(resendIn("0:45"));
		expect(
			screen.queryByRole("button", { name: PT["profile.email.resend"] }),
		).toBeNull();

		await advance(45_000);

		await shows(resendNow);
		expect(buttonNamed(PT["profile.email.resend"])).toBeTruthy();
		expect(hasText(resendIn("0:00"))).toBe(false);
	});

	it("AC-0011-79 Enviar outro código sends one new code", async () => {
		await reachCodeStep();
		await advance(60_000);
		await shows(resendNow);

		click(PT["profile.email.resend"]);

		await shows(resentToast(NEW_EMAIL));
		await shows(resendIn("1:00"));
		expect(callsTo(...CODE)).toHaveLength(2);
		expect(callsTo(...CODE)[1]?.body).toMatchObject({
			email: NEW_EMAIL,
			currentPassword: PASSWORD,
		});
		expect(screen.getByRole("dialog", { name: CODE_TITLE })).toBeTruthy();
	});

	it("AC-0011-95 expired code message", async () => {
		await reachCodeStep();
		await advance(16 * 60_000);
		on(...CONFIRM, {
			status: 400,
			body: { error: "code.expired", field: "code" },
		});

		confirm(server.code);

		await shows(PT["profile.validation.codeExpired"]);
		await shows(resendNow);
		expect(
			before(
				screen.getByLabelText(PT["profile.email.code"]),
				screen.getByText(PT["profile.validation.codeExpired"]),
			),
		).toBe(true);
	});

	it("AC-0011-97 out of attempts", async () => {
		await reachCodeStep();
		await advance(2 * 60_000);
		for (const [i, wrong] of [
			"111111",
			"222222",
			"333333",
			"444444",
		].entries()) {
			confirm(wrong);
			await codeMessage(codeWrong(4 - i));
		}

		confirm("000000");

		await shows(tValidation("code.attempts"));
		await shows(resendNow);
		expect(
			before(
				screen.getByLabelText(PT["profile.email.code"]),
				screen.getByText(tValidation("code.attempts")),
			),
		).toBe(true);
		expect(rowText("E-mail")).toContain("ana@example.com");
	});

	it("AC-0011-104 code.rate-limited toast", async () => {
		await reachCodeStep();
		await advance(20_000);
		click(PT["profile.email.back"]);
		await dialog(TITLE);
		on(...CODE, {
			status: 429,
			body: { error: "code.rate-limited" },
		});

		sendCode();

		await shows(tValidation("code.rate-limited"));
		expect(screen.getByRole("dialog", { name: TITLE })).toBeTruthy();
		expect(fieldValue(PT["profile.email.new"])).toBe(NEW_EMAIL);
	});
});
