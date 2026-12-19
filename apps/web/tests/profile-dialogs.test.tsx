// SPEC-0011 AC-0011-49 to -53: the dialog "Editar dados pessoais". Network and
// DOM contract: profile-harness.
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PT } from "./profile-copy";
import {
	type Backend,
	backend,
	buttonNamed,
	callsTo,
	changeField,
	click,
	dialogClosed,
	dialogNamed,
	fieldValue,
	isDisabled,
	networkDown,
	never,
	on,
	openRow,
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

const PATCH = ["PATCH", "/api/auth/me"] as const;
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

async function openEditor() {
	renderProfile();
	await waitFor(() => expect(rowText("Nome")).toContain("Ana"));
	openRow("Nome");
	return dialogNamed(PT["profile.personal.editTitle"]);
}

describe("Editar dados pessoais", () => {
	it("AC-0011-49 opens filled with the stored values, any of the three rows opens it", async () => {
		await openEditor();

		expect(fieldValue("Nome")).toBe("Ana");
		expect(fieldValue("Sobrenome")).toBe("Souza");
		expect(fieldValue("Apelido")).toBe("ana-souza");
		expect(
			screen.getByText(
				"Aparece para a sua equipe. Use letras minúsculas, números e hífens.",
			),
		).toBeTruthy();
		click(PT["profile.personal.cancel"]);
		await dialogClosed();
		openRow("Apelido");
		expect(await dialogNamed(PT["profile.personal.editTitle"])).toBeTruthy();
		expect(callsTo(...PATCH)).toHaveLength(0);
	});

	it("AC-0011-49 Fechar and Cancelar close it without saving", async () => {
		await openEditor();
		changeField("Nome", "Ana Maria");

		click(/^Fechar/);
		await dialogClosed();
		openRow("Nome");
		await dialogNamed(PT["profile.personal.editTitle"]);
		click(PT["profile.personal.cancel"]);
		await dialogClosed();

		expect(callsTo(...PATCH)).toHaveLength(0);
		expect(rowText("Nome")).toContain("Ana");
		expect(rowText("Nome")).not.toContain("Ana Maria");
	});

	it("AC-0011-49 saving state", async () => {
		await openEditor();
		changeField("Nome", "Ana Maria");
		on(...PATCH, never);

		click(PT["profile.personal.save"]);

		const busy = await screen.findByRole("button", {
			name: PT["profile.personal.saving"],
		});
		expect(isDisabled(busy)).toBe(true);
		expect(callsTo(...PATCH)).toHaveLength(1);
	});

	it("AC-0011-50 saved: dialog closes, toast, rows updated", async () => {
		await openEditor();
		changeField("Nome", " Ana Maria ");

		click(PT["profile.personal.save"]);

		await dialogClosed();
		expect(await screen.findByText(PT["profile.toast.saved"])).toBeTruthy();
		await waitFor(() => expect(rowText("Nome")).toContain("Ana Maria"));
		expect(rowText("Sobrenome")).toContain("Souza");
		expect(callsTo(...PATCH)[0]?.body).toMatchObject({
			name: expect.stringMatching(/^\s*Ana Maria\s*$/),
			surname: "Souza",
			slug: "ana-souza",
		});
	});

	it("AC-0011-51 name.required under Nome", async () => {
		await openEditor();
		changeField("Nome", "");

		click(PT["profile.personal.save"]);

		const dialog = await dialogNamed(PT["profile.personal.editTitle"]);
		expect(
			await within(dialog).findByText(tValidation("name.required")),
		).toBeTruthy();
		expect(callsTo(...PATCH)).toHaveLength(0);
		expect(rowText("Nome")).toContain("Ana");
	});

	it("AC-0011-51 the other required fields and the format are checked before sending", async () => {
		const dialog = await openEditor();
		changeField("Sobrenome", "  ");
		changeField("Apelido", "Ana Souza!");

		click(PT["profile.personal.save"]);

		expect(
			await within(dialog).findByText(tValidation("surname.required")),
		).toBeTruthy();
		expect(within(dialog).getByText(tValidation("slug.pattern"))).toBeTruthy();
		expect(callsTo(...PATCH)).toHaveLength(0);
	});

	it("AC-0011-51 over-long values show the maximum under their field", async () => {
		const dialog = await openEditor();
		changeField("Nome", "a".repeat(81));
		changeField("Apelido", "a".repeat(49));

		click(PT["profile.personal.save"]);

		expect(
			await within(dialog).findByText(PT["profile.validation.max80"]),
		).toBeTruthy();
		expect(
			within(dialog).getByText(PT["profile.validation.max48"]),
		).toBeTruthy();
		expect(callsTo(...PATCH)).toHaveLength(0);
	});

	it("AC-0011-52 slug.taken under Apelido", async () => {
		const dialog = await openEditor();
		changeField("Apelido", "bruno");

		click(PT["profile.personal.save"]);

		expect(
			await within(dialog).findByText(tValidation("slug.taken")),
		).toBeTruthy();
		expect(screen.getByRole("dialog")).toBeTruthy();
		expect(fieldValue("Apelido")).toBe("bruno");
		expect(rowText("Apelido")).toContain("@ana-souza");
		expect(isDisabled(buttonNamed(PT["profile.personal.save"]))).toBe(false);
	});

	it.each([
		{
			failure: "the save fails with 500",
			key: "unexpected",
			script: () => on(...PATCH, unexpected),
		},
		{
			failure: "the server cannot be reached",
			key: "network.unavailable",
			script: () => on(...PATCH, networkDown),
		},
	])("AC-0011-53 save failure toasts ($failure)", async ({ key, script }) => {
		const dialog = await openEditor();
		changeField("Nome", "Ana Maria");
		script();

		click(PT["profile.personal.save"]);

		expect(await screen.findByText(tValidation(key))).toBeTruthy();
		expect(screen.getByRole("dialog")).toBe(dialog);
		expect(fieldValue("Nome")).toBe("Ana Maria");
		expect(isDisabled(buttonNamed(PT["profile.personal.save"]))).toBe(false);
		expect(rowText("Nome")).not.toContain("Ana Maria");
	});
});
