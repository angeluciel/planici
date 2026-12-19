// SPEC-0011 AC-0011-85, -86, -88, -92, -99 to -101: the preferred language
// (Língua preferida), Preferências, Aparência and Formato de hora. Network and
// DOM contract: profile-harness. The account menu's side of -86 and -87 is in
// account-menu.test.tsx.
import { cleanup, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PT } from "./profile-copy";
import {
	type Backend,
	backend,
	callsTo,
	choice,
	click,
	findText,
	hasText,
	isChecked,
	landedOn,
	never,
	noToast,
	on,
	openRow,
	pick,
	profileOf,
	renderPrivateApp,
	renderProfile,
	resetApi,
	resetShell,
	rowText,
	serveProfile,
	setDeviceTheme,
	stubFetch,
	themeOf,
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

const PREFS = ["PATCH", "/api/auth/me/preferences"] as const;
const ME = ["GET", "/api/auth/me"] as const;
let server: Backend;

beforeEach(() => {
	resetApi();
	stubFetch();
	server = backend();
	serveProfile(server);
	setDeviceTheme("light");
});
afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
	resetShell();
});

const withPreferences = (
	preferences: Partial<Backend["profile"]["preferences"]>,
) => {
	server.profile = profileOf({ preferences });
};

describe("Língua preferida", () => {
	it("AC-0011-85 unset, the page's language is checked and the other is offered", async () => {
		renderProfile();
		await waitFor(() =>
			expect(rowText("Língua preferida")).toContain(
				PT["profile.language.ptBR"],
			),
		);

		openRow("Língua preferida");

		expect(
			isChecked(
				await screen.findByRole("radio", { name: PT["profile.language.ptBR"] }),
			),
		).toBe(true);
		expect(isChecked(choice(PT["profile.language.enUS"]))).toBe(false);
	});

	it("AC-0011-85 language switches the address", async () => {
		renderProfile();
		await waitFor(() =>
			expect(rowText("Língua preferida")).toContain(
				PT["profile.language.ptBR"],
			),
		);
		openRow("Língua preferida");
		const english = await screen.findByRole("radio", {
			name: PT["profile.language.enUS"],
		});

		pick(english);

		await waitFor(() => expect(landedOn()).toBe("/en-US/@me"));
		expect(callsTo(...PREFS)).toHaveLength(1);
		expect(callsTo(...PREFS)[0]?.body).toEqual({ language: "en-US" });
		expect(server.profile.preferences.language).toBe("en-US");
	});

	it("AC-0011-101 save failure keeps the current choice (Língua preferida)", async () => {
		renderProfile();
		await waitFor(() =>
			expect(rowText("Língua preferida")).toContain(
				PT["profile.language.ptBR"],
			),
		);
		openRow("Língua preferida");
		const english = await screen.findByRole("radio", {
			name: PT["profile.language.enUS"],
		});
		on(...PREFS, unexpected);

		pick(english);

		expect(await screen.findByText(tValidation("unexpected"))).toBeTruthy();
		expect(isChecked(choice(PT["profile.language.ptBR"]))).toBe(true);
		expect(isChecked(choice(PT["profile.language.enUS"]))).toBe(false);
		expect(landedOn()).toBeNull();
		expect(server.profile.preferences.language).toBeNull();
	});
});

describe("Preferências", () => {
	it("AC-0011-100 preferences loading placeholders", async () => {
		on(...ME, never);

		renderProfile({ page: "preferences" });

		expect(await screen.findByText(PT["profile.loading"])).toBeTruthy();
		expect(
			screen.getByRole("heading", { name: PT["profile.preferences.title"] }),
		).toBeTruthy();
		expect(screen.getAllByTestId("profile-placeholder")).toHaveLength(2);
		expect(
			screen.queryByRole("link", {
				name: new RegExp(`^${PT["profile.appearance.title"]}`),
			}),
		).toBeNull();
	});

	it("AC-0011-100 ready: the line and the rows Aparência and Formato de hora lead to their pages", async () => {
		renderProfile({ page: "preferences" });

		await findText(
			"Como o Planici aparece para você. Vale para a sua conta, em qualquer aparelho.",
		);
		expect(
			screen.getByRole("link", {
				name: new RegExp(`^${PT["profile.appearance.title"]}`),
			}),
		).toBeTruthy();
		expect(hasText("Tema claro, escuro ou igual ao do aparelho.")).toBe(true);
		expect(
			screen.getByRole("link", {
				name: new RegExp(`^${PT["profile.timeFormat.title"]}`),
			}),
		).toBeTruthy();
		expect(hasText("Como os horários aparecem na agenda.")).toBe(true);
	});

	it.each([
		{ page: "appearance" as const, name: "Aparência" },
		{ page: "time-format" as const, name: "Formato de hora" },
	])("AC-0011-99 preference page load error ($name)", async ({ page }) => {
		on(...ME, { status: 500, body: { error: "unexpected" } });

		renderProfile({ page });

		expect(await screen.findByText(PT["profile.error"])).toBeTruthy();
		expect(screen.queryAllByRole("radio")).toHaveLength(0);
		const before = callsTo(...ME).length;

		click(PT["profile.retry"]);

		await waitFor(() => expect(callsTo(...ME).length).toBe(before + 1));
	});
});

describe("Aparência", () => {
	it("AC-0011-86 account theme applies on a new browser", async () => {
		withPreferences({ theme: "dark" });

		renderProfile({ page: "appearance" });

		await waitFor(() => expect(themeOf()).toBe("dark"));
		await waitFor(() =>
			expect(isChecked(choice(PT["profile.appearance.dark"]))).toBe(true),
		);
		expect(isChecked(choice(PT["profile.appearance.system"]))).toBe(false);
	});

	it("AC-0011-86 the account theme applies on any page of the organization, not only here", async () => {
		withPreferences({ theme: "dark" });

		renderPrivateApp({ start: "org" });

		await screen.findByRole("banner");
		await waitFor(() => expect(themeOf()).toBe("dark"));
	});

	it("AC-0011-86 unset, Sistema is checked and the device's theme applies", async () => {
		setDeviceTheme("dark");

		renderProfile({ page: "appearance" });

		await waitFor(() =>
			expect(isChecked(choice(PT["profile.appearance.system"]))).toBe(true),
		);
		await waitFor(() => expect(themeOf()).toBe("dark"));
	});

	it("AC-0011-86 choosing Escuro applies it at once, stores it in the account and moves the check", async () => {
		renderProfile({ page: "appearance" });
		await waitFor(() =>
			expect(isChecked(choice(PT["profile.appearance.system"]))).toBe(true),
		);

		pick(choice(PT["profile.appearance.dark"]));

		await waitFor(() => expect(themeOf()).toBe("dark"));
		await waitFor(() =>
			expect(isChecked(choice(PT["profile.appearance.dark"]))).toBe(true),
		);
		expect(callsTo(...PREFS)[0]?.body).toEqual({ theme: "dark" });
		expect(server.profile.preferences.theme).toBe("dark");
	});

	it("AC-0011-101 save failure keeps the current choice (Aparência)", async () => {
		renderProfile({ page: "appearance" });
		await waitFor(() =>
			expect(isChecked(choice(PT["profile.appearance.system"]))).toBe(true),
		);
		on(...PREFS, unexpected);

		pick(choice(PT["profile.appearance.dark"]));

		expect(await screen.findByText(tValidation("unexpected"))).toBeTruthy();
		expect(isChecked(choice(PT["profile.appearance.system"]))).toBe(true);
		expect(isChecked(choice(PT["profile.appearance.dark"]))).toBe(false);
		await waitFor(() => expect(themeOf()).toBe("light"));
		expect(server.profile.preferences.theme).toBe("system");
	});
});

describe("Formato de hora", () => {
	it("AC-0011-88 time format 24 horas", async () => {
		renderProfile({ page: "time-format" });
		await waitFor(() =>
			expect(isChecked(choice(PT["profile.timeFormat.auto"]))).toBe(true),
		);
		expect(hasText("Segue o idioma da conta. Ex.: 14:30")).toBe(true);
		expect(hasText("Ex.: 2:30 PM")).toBe(true);

		pick(choice(PT["profile.timeFormat.h24"]));

		expect(
			await screen.findByText(PT["profile.timeFormat.savedToast"]),
		).toBeTruthy();
		await waitFor(() =>
			expect(isChecked(choice(PT["profile.timeFormat.h24"]))).toBe(true),
		);
		expect(isChecked(choice(PT["profile.timeFormat.auto"]))).toBe(false);
		expect(callsTo(...PREFS)[0]?.body).toEqual({ timeFormat: "24h" });
		expect(server.profile.preferences.timeFormat).toBe("24h");
	});

	it("AC-0011-92 time format save failure keeps the check", async () => {
		renderProfile({ page: "time-format" });
		await waitFor(() =>
			expect(isChecked(choice(PT["profile.timeFormat.auto"]))).toBe(true),
		);
		on(...PREFS, unexpected);

		pick(choice(PT["profile.timeFormat.h12"]));

		expect(await screen.findByText(tValidation("unexpected"))).toBeTruthy();
		expect(isChecked(choice(PT["profile.timeFormat.auto"]))).toBe(true);
		expect(isChecked(choice(PT["profile.timeFormat.h12"]))).toBe(false);
		expect(screen.queryByText(PT["profile.timeFormat.savedToast"])).toBeNull();
		expect(noToast()).toBe(false);
	});
});
