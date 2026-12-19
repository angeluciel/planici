// SPEC-0011 AC-0011-02, -03, -08, -09, -45, -46, -47, -59, -73, -80, -81, -82:
// the profile page ("Dados pessoais" and the navigation around it). The BFF is
// faked by profile-harness, whose header states the intended component and DOM
// contract. Device zone America/Sao_Paulo (vitest.config.mts).
import {
	cleanup,
	fireEvent,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EN, PT } from "./profile-copy";
import {
	ANA_ID,
	type Backend,
	backend,
	CARLA,
	callsTo,
	findProfile,
	findText,
	hasText,
	NARROW,
	navigatedTo,
	never,
	on,
	orgLink,
	profileOf,
	renderProfile,
	resetApi,
	resetShell,
	rowOf,
	rowText,
	serveProfile,
	stubFetch,
	WIDE,
	wentToSignInFor,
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

const ME = ["GET", "/api/auth/me"] as const;
const rowLabels = () =>
	within(
		screen.getByRole("list", {
			name: PT["profile.personal.title"],
			hidden: true,
		}),
	)
		.getAllByRole("listitem", { hidden: true })
		.map((item) => item.firstElementChild?.textContent?.trim() ?? "");

describe("Dados pessoais, ready", () => {
	it("AC-0011-02 the page shows Dados pessoais with Ana's data", async () => {
		renderProfile();

		await findProfile();
		expect(
			screen.getByRole("heading", { name: PT["profile.personal.title"] }),
		).toBeTruthy();
		await waitFor(() => expect(rowText("Nome")).toContain("Ana"));
		expect(rowText("Sobrenome")).toContain("Souza");
		expect(rowText("Apelido")).toContain("@ana-souza");
		expect(rowText("E-mail")).toContain("ana@example.com");
		expect(rowText("Telefone")).toContain(PT["profile.phone.empty"]);
		expect(rowText("Língua preferida")).toContain(PT["profile.language.ptBR"]);
		expect(hasText(PT["profile.personal.subtitle"])).toBe(true);
	});

	it("AC-0011-03 en-US labels", async () => {
		renderProfile({ locale: "en-US" });

		expect(
			await screen.findByRole("heading", {
				name: EN["profile.personal.title"],
			}),
		).toBeTruthy();
		expect(screen.getAllByText(EN["profile.nav.title"]).length).toBeGreaterThan(
			0,
		);
		const list = await screen.findByRole("list", {
			name: EN["profile.personal.title"],
			hidden: true,
		});
		for (const label of [
			EN["profile.personal.name"],
			EN["profile.personal.surname"],
			EN["profile.personal.slug"],
		]) {
			expect(within(list).getByText(label)).toBeTruthy();
		}
	});

	it("AC-0011-73 rows only, no text input", async () => {
		renderProfile();
		await waitFor(() => expect(rowText("Nome")).toContain("Ana"));

		expect(screen.queryAllByRole("textbox")).toHaveLength(0);
		expect(screen.queryAllByRole("combobox")).toHaveLength(0);
		expect(rowLabels()).toEqual([
			"Nome",
			"Sobrenome",
			"Apelido",
			"E-mail",
			"Telefone",
			"Língua preferida",
			"Conta criada em",
		]);
	});

	it("AC-0011-59 Google-only E-mail row", async () => {
		server.profile = CARLA;

		renderProfile();

		await waitFor(() =>
			expect(rowText("E-mail")).toContain("carla@example.com"),
		);
		expect(rowText("E-mail")).toContain(PT["profile.email.googleOnly"]);
		const row = rowOf("E-mail");
		expect(within(row).queryByRole("button", { hidden: true })).toBeNull();
		fireEvent.click(row);
		expect(screen.queryByRole("dialog")).toBeNull();
	});

	it("AC-0011-59 an account with a password opens the e-mail dialog from its row", async () => {
		renderProfile();
		await waitFor(() => expect(rowText("E-mail")).toContain("ana@example.com"));

		expect(
			within(rowOf("E-mail")).getByRole("button", { hidden: true }),
		).toBeTruthy();
		expect(rowText("E-mail")).not.toContain(PT["profile.email.googleOnly"]);
	});

	it.each([
		{
			origin: "from a registration the CDN reported as BR",
			country: "BR",
			line: "Brasil",
		},
		{
			origin: "before this spec, with no country stored",
			country: null,
			line: null,
		},
	])("AC-0011-82 creation date and country ($origin)", async ({
		country,
		line,
	}) => {
		server.profile = profileOf({ createdCountry: country });

		renderProfile();

		await waitFor(() =>
			expect(rowText("Conta criada em")).toContain("16/12/2026, 08:00"),
		);
		if (line) expect(rowText("Conta criada em")).toContain(line);
		else expect(rowText("Conta criada em")).not.toContain("Brasil");
		expect(document.body.textContent).not.toMatch(/\b\d{1,3}(\.\d{1,3}){3}\b/);
		expect(
			within(rowOf("Conta criada em")).queryByRole("button", { hidden: true }),
		).toBeNull();
	});
});

describe("Dados pessoais, loading and failing", () => {
	it("AC-0011-45 loading placeholders", async () => {
		on(...ME, never);

		renderProfile();

		expect(await screen.findByText(PT["profile.loading"])).toBeTruthy();
		expect(
			screen.getByRole("heading", { name: PT["profile.personal.title"] }),
		).toBeTruthy();
		expect(screen.getAllByTestId("profile-placeholder")).toHaveLength(7);
		for (const value of ["Ana", "Souza", "ana-souza", "ana@example.com"]) {
			expect(screen.queryByText(new RegExp(value))).toBeNull();
		}
	});

	it.each([
		{ failure: "500", reply: { status: 500, body: { error: "unexpected" } } },
		{
			failure: "403 account.inactive",
			reply: { status: 403, body: { error: "account.inactive" } },
		},
	])("AC-0011-46 load error ($failure) and retry", async ({ reply }) => {
		on(...ME, reply);

		renderProfile();

		expect(await screen.findByText(PT["profile.error"])).toBeTruthy();
		expect(screen.queryByText("ana@example.com")).toBeNull();
		const before = callsTo(...ME).length;

		fireEvent.click(screen.getByRole("button", { name: PT["profile.retry"] }));

		await waitFor(() => expect(callsTo(...ME).length).toBe(before + 1));
	});

	it("AC-0011-46 the retry shows the profile once the server answers", async () => {
		on(...ME, { status: 500, body: { error: "unexpected" } });
		renderProfile();
		await screen.findByText(PT["profile.error"]);
		on(...ME, () => ({ status: 200, body: server.profile }));

		fireEvent.click(screen.getByRole("button", { name: PT["profile.retry"] }));

		await waitFor(() => expect(rowText("Nome")).toContain("Ana"));
		expect(screen.queryByText(PT["profile.error"])).toBeNull();
	});

	it("AC-0011-47 a session that cannot be renewed goes to sign-in with next=/@me", async () => {
		on(...ME, { status: 401, body: { error: "session.expired" } });

		renderProfile();

		await waitFor(() => expect(wentToSignInFor("/@me")).toBe(true));
		expect(screen.queryByText("ana@example.com")).toBeNull();
	});
});

describe("without an organization", () => {
	beforeEach(() => {
		server.activeTenant = null;
	});

	it("AC-0011-08 profile without an organization", async () => {
		renderProfile();

		await waitFor(() => expect(rowText("Nome")).toContain("Ana"));
		expect(navigatedTo()).toEqual([]);
	});

	it("AC-0011-09 Voltar ao app without an organization goes to /orgs", async () => {
		renderProfile();
		await waitFor(() => expect(rowText("Nome")).toContain("Ana"));

		const back = await screen.findByRole("link", {
			name: PT["profile.nav.back"],
		});
		await waitFor(() => expect(back.getAttribute("href")).toBe("/orgs"));
	});
});

describe("Voltar ao app and the header", () => {
	it("AC-0011-81 Voltar ao app goes to the last organization", async () => {
		renderProfile({ width: WIDE });

		const back = await screen.findByRole("link", {
			name: PT["profile.nav.back"],
		});
		await waitFor(() =>
			expect(back.getAttribute("href")).toBe(`/orgs/${ANA_ID}`),
		);
	});

	it("AC-0011-81 on a desktop-width window the header shows the organization in the switcher", async () => {
		renderProfile({ width: WIDE });

		expect(await screen.findByRole("banner")).toBeTruthy();
		await waitFor(() => expect(orgLink("Studio Ana")).toBeTruthy());
	});

	it("AC-0011-81 on a phone the profile pages have no app header", async () => {
		renderProfile({ width: NARROW });
		await findText(PT["profile.nav.subtitle"]);

		expect(screen.queryByRole("banner")).toBeNull();
	});
});

describe("navigation", () => {
	it("AC-0011-80 desktop: a side bar with Voltar ao app, Perfil, Conta (marked) and Preferências, next to Dados pessoais", async () => {
		renderProfile({ width: WIDE });

		const nav = await screen.findByRole("navigation", {
			name: PT["profile.nav.title"],
		});
		expect(
			within(nav).getByRole("link", { name: PT["profile.nav.back"] }),
		).toBeTruthy();
		expect(within(nav).getByText(PT["profile.nav.title"])).toBeTruthy();
		const account = within(nav).getByRole("link", {
			name: PT["profile.nav.account"],
		});
		expect(account.getAttribute("aria-current")).toBe("page");
		const preferences = within(nav).getByRole("link", {
			name: PT["profile.nav.preferences"],
		});
		expect(preferences.getAttribute("aria-current")).toBeNull();
		await findProfile();
		expect(hasText(PT["profile.personal.subtitle"])).toBe(true);
		expect(screen.queryByText(/Segurança e acesso/)).toBeNull();
	});

	it("AC-0011-80 phone: Perfil, its line and the rows Conta and Preferências only", async () => {
		renderProfile({ width: NARROW });

		await findText(PT["profile.nav.subtitle"]);
		expect(
			screen.getByRole("heading", { name: PT["profile.nav.title"] }),
		).toBeTruthy();
		expect(
			screen.queryByRole("navigation", { name: PT["profile.nav.title"] }),
		).toBeNull();
		const account = screen.getByRole("link", { name: /^Conta/ });
		expect(account.textContent).toContain(PT["profile.nav.accountHint"]);
		const preferences = screen.getByRole("link", { name: /^Preferências/ });
		expect(preferences.textContent).toContain(
			PT["profile.nav.preferencesHint"],
		);
		expect(
			screen.queryByRole("list", {
				name: PT["profile.personal.title"],
				hidden: true,
			}),
		).toBeNull();
		expect(screen.queryByText(/Segurança e acesso/)).toBeNull();
	});

	it("AC-0011-80 phone: the Conta page has the back link Perfil above Dados pessoais", async () => {
		renderProfile({ width: NARROW, page: "account" });

		await waitFor(() => expect(rowText("Nome")).toContain("Ana"));
		expect(
			screen.getByRole("link", { name: PT["profile.nav.title"] }),
		).toBeTruthy();
	});

	it("AC-0011-80 phone: the Preferências page has the back link Perfil and the rows Aparência and Formato de hora", async () => {
		renderProfile({ width: NARROW, page: "preferences" });

		await findText(PT["profile.appearance.title"]);
		expect(
			screen.getByRole("link", { name: PT["profile.nav.title"] }),
		).toBeTruthy();
		expect(
			screen.getByRole("link", {
				name: new RegExp(`^${PT["profile.appearance.title"]}`),
			}),
		).toBeTruthy();
		expect(
			screen.getByRole("link", {
				name: new RegExp(`^${PT["profile.timeFormat.title"]}`),
			}),
		).toBeTruthy();
	});

	it("AC-0011-80 phone: Aparência and Formato de hora have the back link Preferências", async () => {
		for (const page of ["appearance", "time-format"] as const) {
			renderProfile({ width: NARROW, page });
			await waitFor(() => expect(screen.getAllByRole("radio").length).toBe(3));

			expect(
				screen.getByRole("link", { name: PT["profile.preferences.title"] }),
			).toBeTruthy();
			cleanup();
			resetShell();
		}
	});
});
