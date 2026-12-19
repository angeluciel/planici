// SPEC-0011 AC-0011-108 to -110: the dialog "Telefone" (R18, §4.6). Network and
// DOM contract: profile-harness.
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PT } from "./profile-copy";
import {
	type Backend,
	backend,
	callsTo,
	changeField,
	click,
	dialogClosed,
	dialogNamed,
	fieldValue,
	hasText,
	on,
	openRow,
	profileOf,
	renderProfile,
	resetApi,
	resetShell,
	rowText,
	serveProfile,
	stubFetch,
	tValidation,
	unexpected,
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

const PATCH = ["PATCH", "/api/auth/me/phone"] as const;
const STORED = "+5511912345678";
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

async function openPhone() {
	renderProfile();
	await waitFor(() => expect(rowText("Nome")).toContain("Ana"));
	openRow("Telefone");
	return dialogNamed(PT["profile.phone.title"]);
}

const digitsSent = () =>
	String(
		(callsTo(...PATCH)[0]?.body as { phone: string | null }).phone,
	).replace(/\D/g, "");

describe("Telefone", () => {
	it("AC-0011-108 opens with Brasil (+55), an empty Número, its hint and no Remover telefone", async () => {
		const dialog = await openPhone();

		expect(within(dialog).getAllByText("Brasil (+55)").length).toBeGreaterThan(
			0,
		);
		expect(fieldValue(PT["profile.phone.number"])).toBe("");
		expect(hasText("Opcional. Só você vê esse número.")).toBe(true);
		expect(
			within(dialog).getByRole("button", { name: "Cancelar" }),
		).toBeTruthy();
		expect(within(dialog).getByRole("button", { name: "Salvar" })).toBeTruthy();
		expect(
			within(dialog).queryByRole("button", {
				name: PT["profile.phone.remove"],
			}),
		).toBeNull();
	});

	it("AC-0011-108 saves the phone", async () => {
		await openPhone();
		changeField(PT["profile.phone.number"], "11 91234-5678");

		click("Salvar");

		await dialogClosed();
		expect(
			await screen.findByText(PT["profile.phone.savedToast"]),
		).toBeTruthy();
		await waitFor(() =>
			expect(rowText("Telefone")).toContain("+55 11 91234-5678"),
		);
		expect(digitsSent()).toBe("5511912345678");
	});

	it("AC-0011-108 a save that fails with 500 keeps the dialog and what was typed", async () => {
		const dialog = await openPhone();
		changeField(PT["profile.phone.number"], "11 91234-5678");
		on(...PATCH, unexpected);

		click("Salvar");

		expect(await screen.findByText(tValidation("unexpected"))).toBeTruthy();
		expect(screen.getByRole("dialog")).toBe(dialog);
		expect(fieldValue(PT["profile.phone.number"])).toMatch(/91234/);
		expect(rowText("Telefone")).toContain(PT["profile.phone.empty"]);
	});

	it("AC-0011-109 removes the phone", async () => {
		server.profile = profileOf({ phone: STORED });
		renderProfile();
		await waitFor(() =>
			expect(rowText("Telefone")).toContain("+55 11 91234-5678"),
		);
		openRow("Telefone");
		await dialogNamed(PT["profile.phone.title"]);

		click(PT["profile.phone.remove"]);

		expect(
			await screen.findByText(PT["profile.phone.removedToast"]),
		).toBeTruthy();
		await dialogClosed();
		await waitFor(() =>
			expect(rowText("Telefone")).toContain(PT["profile.phone.empty"]),
		);
		expect((callsTo(...PATCH)[0]?.body as { phone: unknown }).phone).toBeNull();
	});

	it("AC-0011-109 Salvar with Número empty removes it too", async () => {
		server.profile = profileOf({ phone: STORED });
		renderProfile();
		await waitFor(() =>
			expect(rowText("Telefone")).toContain("+55 11 91234-5678"),
		);
		openRow("Telefone");
		await dialogNamed(PT["profile.phone.title"]);
		changeField(PT["profile.phone.number"], "");

		click("Salvar");

		expect(
			await screen.findByText(PT["profile.phone.removedToast"]),
		).toBeTruthy();
		await waitFor(() =>
			expect(rowText("Telefone")).toContain(PT["profile.phone.empty"]),
		);
	});

	it("AC-0011-110 invalid number sends nothing", async () => {
		const dialog = await openPhone();
		changeField(PT["profile.phone.number"], "1234");

		click("Salvar");

		expect(
			await within(dialog).findByText(PT["profile.validation.phoneInvalid"]),
		).toBeTruthy();
		expect(callsTo(...PATCH)).toHaveLength(0);
		expect(rowText("Telefone")).toContain(PT["profile.phone.empty"]);
	});

	it("AC-0011-110 a number valid only for another country of the same dialing code sends nothing", async () => {
		// R18: +1 is shared by the United States and Canada; 416 is a Canadian area code
		server.profile = profileOf({ phone: "+12025550123" });
		const dialog = await openPhone();
		changeField(PT["profile.phone.number"], "416 555 0123");

		click("Salvar");

		expect(
			await within(dialog).findByText(PT["profile.validation.phoneInvalid"]),
		).toBeTruthy();
		expect(callsTo(...PATCH)).toHaveLength(0);
	});

	it("AC-0011-108 sends the chosen country with the number", async () => {
		await openPhone();
		changeField(PT["profile.phone.number"], "11 91234-5678");

		click("Salvar");

		await waitFor(() => expect(callsTo(...PATCH)).toHaveLength(1));
		expect(callsTo(...PATCH)[0]?.body).toEqual({
			phone: "+5511912345678",
			country: "BR",
		});
	});

	it("AC-0011-110 a number the API refuses (phone.invalid) shows the same message under Número", async () => {
		const dialog = await openPhone();
		changeField(PT["profile.phone.number"], "11 91234-5678");
		on(...PATCH, {
			status: 400,
			body: { error: "phone.invalid", field: "phone" },
		});

		click("Salvar");

		expect(
			await within(dialog).findByText(PT["profile.validation.phoneInvalid"]),
		).toBeTruthy();
		expect(screen.getByRole("dialog")).toBe(dialog);
	});
});
