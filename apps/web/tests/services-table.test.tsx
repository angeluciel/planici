// W-stable: SPEC-0016 on a wide screen (at least 64rem): the table of services
// grouped by template, the selection and the details card, the row menu, and the
// widths. The BFF transport is faked by services-harness; the page runs with the
// real adapter, the real Query client factory and the real messages, and the
// state behind the fake API is one `Backend`, so an archive or a delete shows in
// the next list read.
//
// Contracts these tests hold the page to, beyond the copy keys of §8:
// - the table has column headers; a group row is a body row with no cell; a
//   service row has cells and a name control (a button that carries
//   `aria-pressed` when rows can be selected, a link when they cannot);
// - the details card is a region named after the service;
// - a row's menu is a button named "Mais ações" (services.actions.menu).
import type { ServiceSummary } from "@planici/schemas";
import {
	cleanup,
	fireEvent,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ServicesList } from "@/app/[lang]/(private)/orgs/[tenant]/services/_components/services-list";
import {
	type Backend,
	backend,
	calls,
	callsTo,
	formCountsOf,
	leafTexts,
	listReply,
	navigatedTo,
	on,
	plain,
	press,
	renderServices,
	resetApi,
	restoreServicesScreen,
	rowOf,
	serveBackend,
	serveList,
	serveServiceTemplates,
	servicePath,
	serviceRow,
	serviceTemplateSummary,
	setRoute,
	setServicesScreen,
	spyScrollTo,
	stubFetch,
	stubIntersection,
	TENANT,
	ts,
} from "./services-harness";

vi.mock("axios", async (importOriginal) => {
	const mod = await importOriginal<typeof import("axios")>();
	const harness = await import("./services-harness");
	harness.installAxiosAdapter(mod.default, mod.AxiosError);
	return mod;
});
vi.mock("@/i18n/navigation", async () =>
	(await import("./services-harness")).i18nNavigationMock(),
);
vi.mock("next/navigation", async () =>
	(await import("./services-harness")).nextNavigationMock(),
);

let io: ReturnType<typeof stubIntersection>;
let scrollTo: ReturnType<typeof spyScrollTo>;

beforeEach(() => {
	resetApi();
	stubFetch();
	setRoute({});
	io = stubIntersection();
	scrollTo = spyScrollTo();
	setServicesScreen("wide");
});
afterEach(() => {
	cleanup();
	scrollTo.mockRestore();
	vi.unstubAllGlobals();
	restoreServicesScreen();
});

// ------------------------------------------------------------------ fixtures
// The services of §10: "Consulta" has "Avaliação inicial" and "Retorno" (version
// 1, no custom field); "Estética" has "Peeling" (version 1, 5 custom fields).

const CONSULTA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const ESTETICA = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const TERAPIA = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const CONSULTA_T = {
	id: CONSULTA,
	name: "Consulta",
	status: "active",
} as const;
const ESTETICA_T = {
	id: ESTETICA,
	name: "Estética",
	status: "active",
} as const;

const inConsulta = (name: string, over: Partial<ServiceSummary> = {}) =>
	serviceRow(name, { formId: CONSULTA, formName: "Consulta", ...over });
const inEstetica = (name: string, over: Partial<ServiceSummary> = {}) =>
	serviceRow(name, {
		formId: ESTETICA,
		formName: "Estética",
		customFieldCount: 5,
		...over,
	});

const avaliacao = () =>
	inConsulta("Avaliação inicial", { durationMinutes: 60, priceCents: 15000 });
const retorno = () =>
	inConsulta("Retorno", { durationMinutes: 30, priceCents: 9000 });
const peeling = (over: Partial<ServiceSummary> = {}) =>
	inEstetica("Peeling", { durationMinutes: 80, priceCents: 32000, ...over });

const studio = () =>
	backend([avaliacao(), retorno(), peeling()], [CONSULTA_T, ESTETICA_T]);

/** Serves the backend and the templates behind the Modelo control, then mounts /services. */
async function open(b: Backend = studio(), wait?: string) {
	serveBackend(b);
	serveServiceTemplates(
		b.templates.map((t) =>
			serviceTemplateSummary(t.name, { id: t.id, status: t.status }),
		),
	);
	const view = renderServices(<ServicesList />);
	await screen.findByText(
		wait ?? b.services.find((s) => s.status === "active")?.name ?? "",
	);
	return view;
}

const idOf = (b: Backend, name: string) => {
	const row = b.services.find((s) => s.name === name);
	if (!row) throw new Error(`no service ${name}`);
	return row.id;
};
const pagePath = (id: string) => `/orgs/${TENANT}/services/${id}`;

// ------------------------------------------------------------------ helpers

const listCalls = () => callsTo("GET", "/api/services");
const post = (id: string, action: string) =>
	callsTo("POST", `${servicePath(id)}/${action}`);
const total = (count: number) => ts("list.count", { count });

const nameControl = (row: HTMLElement): HTMLElement | undefined =>
	[
		...within(row).queryAllByRole("button"),
		...within(row).queryAllByRole("link"),
	].sort((a, b) =>
		a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
	)[0];

/** The body rows: a service row is its name, a group row is "group <template> <count>". */
function listing(): string[] {
	return screen.queryAllByRole("row").flatMap((row) => {
		if (row.closest("thead")) return [];
		if (within(row).queryAllByRole("cell").length === 0)
			return [`group ${plain(row.textContent)}`];
		return [nameControl(row)?.textContent?.trim() ?? ""];
	});
}
const groups = () => listing().filter((entry) => entry.startsWith("group "));
const dataRows = () =>
	screen
		.queryAllByRole("row")
		.filter((row) => within(row).queryAllByRole("cell").length > 0);

/** The name control of a service's row. */
const nameOf = (name: string) =>
	screen.getByRole("button", { name }) as HTMLElement;
/** The names of the rows marked as selected. */
const selected = () =>
	screen
		.queryAllByRole("button", { pressed: true })
		.map((el) => el.textContent?.trim());
const card = (name: string) => screen.queryByRole("region", { name });
const waitCard = (name: string) =>
	screen.findByRole("region", { name }) as Promise<HTMLElement>;

/** Clicks the name as a user does: focus, then click. */
function select(name: string) {
	const control = nameOf(name);
	control.focus();
	fireEvent.click(control);
}

/** Selects the row and waits for its card; proves the card was open. */
async function selectAndSee(name: string) {
	select(name);
	expect(selected()).toEqual([name]);
	return waitCard(name);
}

const searchBox = () => screen.getByLabelText(ts("list.search"));
const typeSearch = (value: string) =>
	fireEvent.change(searchBox(), { target: { value } });
const pickerButton = (label: string) =>
	screen.findByRole("button", {
		name: (name: string) => name.startsWith(`${label}:`),
	});
async function choose(label: string, option: string) {
	press(await pickerButton(label));
	press(await screen.findByRole("menuitemradio", { name: option }));
}
async function chooseStatus(label: string) {
	press(await screen.findByRole("radio", { name: label }));
}

async function openRowMenu(name: string) {
	press(within(rowOf(name)).getByRole("button", { name: ts("actions.menu") }));
	return screen.findByRole("menu");
}
async function rowAction(name: string, action: string) {
	const menu = await openRowMenu(name);
	press(await within(menu).findByRole("menuitem", { name: action }));
}

const scrollToEnd = () => waitFor(() => expect(io.revealLast()).toBe(true));
const pressEsc = (target?: Element | null) =>
	fireEvent.keyDown(target ?? document.activeElement ?? document.body, {
		key: "Escape",
		code: "Escape",
	});

// -------------------------------------------------------------------- table

describe("Table and groups", () => {
	it("AC-0016-01 shows the columns, and '1h' and 'R$ 150,00' with no initials in the row", async () => {
		await open();

		for (const name of ["Serviço", "Duração", "Preço"]) {
			expect(screen.getByRole("columnheader", { name })).toBeTruthy();
		}
		const texts = leafTexts(rowOf("Avaliação inicial")).map(plain);
		expect(texts).toContain("1h");
		expect(texts).toContain("R$ 150,00");
		expect(texts).not.toContain("AI");
	});

	it("AC-0016-01 shows 'R$ 0,00' for a free service and the minutes alone under an hour", async () => {
		await open(
			backend(
				[inConsulta("Triagem", { durationMinutes: 45, priceCents: 0 })],
				[CONSULTA_T],
			),
		);

		const texts = within(rowOf("Triagem"))
			.getAllByRole("cell")
			.map((cell) => plain(cell.textContent));

		expect(texts).toContain("45min");
		expect(texts).toContain("R$ 0,00");
	});

	it("AC-0016-01 shows '1h 30min' for an hour and a half", async () => {
		await open(
			backend([inConsulta("Longa", { durationMinutes: 90 })], [CONSULTA_T]),
		);

		expect(
			within(rowOf("Longa"))
				.getAllByRole("cell")
				.map((cell) => plain(cell.textContent)),
		).toContain("1h 30min");
	});

	it("AC-0016-02 opens under 'Por modelo' with each group before its services", async () => {
		await open();

		expect(listing()).toEqual([
			"group Consulta 2",
			"Avaliação inicial",
			"Retorno",
			"group Estética 1",
			"Peeling",
		]);
		const sort = await pickerButton(ts("list.sort.label"));
		expect(plain(sort.textContent)).toBe(
			`${ts("list.sort.label")}: ${ts("list.sort.form")}`,
		);
		expect(ts("list.sort.form")).toBe("Por modelo");
		expect(listCalls().at(0)?.query.get("sort")).toBe("form");
	});

	it("AC-0016-03 a second page of the same template adds no second group row", async () => {
		const b = backend(
			Array.from({ length: 60 }, (_, i) =>
				inConsulta(`Sessão ${String(i).padStart(3, "0")}`),
			),
			[CONSULTA_T],
		);
		await open(b);
		expect(dataRows()).toHaveLength(50);
		expect(groups()).toHaveLength(1);

		await scrollToEnd();

		await screen.findByText("Sessão 059");
		expect(dataRows()).toHaveLength(60);
		expect(groups()).toEqual(["group Consulta 60"]);
		// the group row stays first; the new rows follow the first 50
		expect(listing()[0]).toBe("group Consulta 60");
		expect(listing().at(-1)).toBe("Sessão 059");
	});

	it("AC-0016-04 the group shows 60, from the server, with 50 rows loaded", async () => {
		const b = backend(
			Array.from({ length: 60 }, (_, i) =>
				inConsulta(`Sessão ${String(i).padStart(3, "0")}`),
			),
			[CONSULTA_T],
		);

		await open(b);

		expect(dataRows()).toHaveLength(50);
		expect(groups()).toEqual(["group Consulta 60"]);
	});

	it("AC-0016-05 under 'Nome (A–Z)' shows no group row and a template badge in each row", async () => {
		await open();

		await choose(ts("list.sort.label"), "Nome (A–Z)");

		await waitFor(() => expect(groups()).toHaveLength(0));
		await waitFor(() =>
			expect(listing()).toEqual(["Avaliação inicial", "Peeling", "Retorno"]),
		);
		expect(leafTexts(rowOf("Avaliação inicial"))).toContain("Consulta");
		expect(leafTexts(rowOf("Retorno"))).toContain("Consulta");
		expect(leafTexts(rowOf("Peeling"))).toContain("Estética");
		expect(listCalls().at(-1)?.query.get("sort")).toBe("name");
	});

	it("AC-0016-06 starts again from 'Por modelo', with nothing selected, when reopened", async () => {
		const first = await open();
		await choose(ts("list.sort.label"), "Nome (Z–A)");
		await waitFor(() =>
			expect(listing()).toEqual(["Retorno", "Peeling", "Avaliação inicial"]),
		);
		await selectAndSee("Peeling");

		first.unmount();
		renderServices(<ServicesList />);

		await screen.findByText("Avaliação inicial");
		const sort = await pickerButton(ts("list.sort.label"));
		expect(plain(sort.textContent)).toBe(
			`${ts("list.sort.label")}: ${ts("list.sort.form")}`,
		);
		expect(listing()[0]).toBe("group Consulta 2");
		expect(selected()).toEqual([]);
		expect(card("Peeling")).toBeNull();
	});

	it("AC-0016-07 only the archived service has the 'Arquivado' badge under 'Todos'", async () => {
		const b = backend(
			[
				avaliacao(),
				retorno(),
				peeling(),
				inConsulta("Laser antigo", { status: "inactive" }),
			],
			[CONSULTA_T, ESTETICA_T],
		);
		await open(b);

		await chooseStatus("Todos");

		await screen.findByText("Laser antigo");
		expect(ts("list.inactiveBadge")).toBe("Arquivado");
		expect(leafTexts(rowOf("Laser antigo"))).toContain(
			ts("list.inactiveBadge"),
		);
		for (const name of ["Avaliação inicial", "Retorno", "Peeling"]) {
			expect(leafTexts(rowOf(name))).not.toContain(ts("list.inactiveBadge"));
		}
	});

	it("AC-0016-43 with one template chosen its group row still shows, with 2", async () => {
		await open();

		await choose(ts("list.filter.form"), "Consulta");

		await waitFor(() =>
			expect(listing()).toEqual([
				"group Consulta 2",
				"Avaliação inicial",
				"Retorno",
			]),
		);
		expect(listCalls().at(-1)?.query.get("formId")).toBe(CONSULTA);
	});
});

// ---------------------------------------------------------- selection and card

describe("Selection and card", () => {
	it("AC-0016-08 a first click selects the row, opens the card and does not navigate", async () => {
		await open();
		expect(selected()).toEqual([]);
		expect(card("Peeling")).toBeNull();

		select("Peeling");

		expect(selected()).toEqual(["Peeling"]);
		expect(
			within(rowOf("Peeling")).getByRole("link", { name: ts("list.openPage") }),
		).toBeTruthy();
		await waitCard("Peeling");
		expect(navigatedTo()).toEqual([]);
		// only the selected row has the link
		expect(
			within(rowOf("Retorno")).queryByRole("link", {
				name: ts("list.openPage"),
			}),
		).toBeNull();
	});

	it("AC-0016-08 a click anywhere on the row selects it too", async () => {
		await open();

		fireEvent.click(
			within(rowOf("Peeling")).getAllByRole("cell")[1] as HTMLElement,
		);

		await waitCard("Peeling");
		expect(selected()).toEqual(["Peeling"]);
		expect(navigatedTo()).toEqual([]);
	});

	it("AC-0016-09 the card shows name, template and version, duration, price and 5 more fields", async () => {
		await open();

		select("Peeling");

		const region = await waitCard("Peeling");
		const text = plain(region.textContent);
		expect(text).toContain("Peeling");
		expect(text).toContain("Estética · Versão 1");
		expect(text).toContain("1h 20min");
		expect(text).toContain("R$ 320,00");
		expect(text).toContain("Mais 5 campos na página do serviço");
	});

	it("AC-0016-10 the card says nothing about more fields when there are none", async () => {
		await open();

		select("Retorno");

		const region = await waitCard("Retorno");
		expect(plain(region.textContent)).toContain("Consulta · Versão 1");
		expect(within(region).queryByText(/na página do serviço/)).toBeNull();
		expect(within(region).queryByText(/campo/)).toBeNull();
	});

	it("AC-0016-11 the card says 'Mais 1 campo' for one", async () => {
		await open(
			backend(
				[inEstetica("Depilação", { customFieldCount: 1 }), retorno()],
				[CONSULTA_T, ESTETICA_T],
			),
		);

		select("Depilação");

		const region = await waitCard("Depilação");
		expect(plain(region.textContent)).toContain(
			"Mais 1 campo na página do serviço",
		);
		expect(plain(region.textContent)).not.toContain("campos");
	});

	it("AC-0016-12 a click on the selected row opens its page", async () => {
		const b = studio();
		await open(b);
		await selectAndSee("Peeling");
		expect(navigatedTo()).toEqual([]);

		fireEvent.click(nameOf("Peeling"));

		expect(navigatedTo()).toEqual([pagePath(idOf(b, "Peeling"))]);
	});

	it("AC-0016-13 'Abrir página' on the card leads to the page", async () => {
		const b = studio();
		await open(b);
		const region = await selectAndSee("Peeling");

		const link = within(region).getByRole("link", {
			name: ts("list.openPage"),
		});

		expect(link.getAttribute("href")).toBe(pagePath(idOf(b, "Peeling")));
	});

	it("AC-0016-14 'Editar' on the card leads to the edit page", async () => {
		const b = studio();
		await open(b);
		const region = await selectAndSee("Peeling");

		const link = within(region).getByRole("link", { name: ts("form.edit") });

		expect(link.getAttribute("href")).toBe(
			`${pagePath(idOf(b, "Peeling"))}/edit`,
		);
	});

	it("AC-0016-15 a click on another row moves the selection and the card", async () => {
		await open();
		await selectAndSee("Peeling");

		select("Retorno");

		await waitCard("Retorno");
		expect(selected()).toEqual(["Retorno"]);
		expect(card("Peeling")).toBeNull();
		expect(navigatedTo()).toEqual([]);
	});

	it("AC-0016-16 the close control closes the card and focuses the row's name", async () => {
		await open();
		const region = await selectAndSee("Peeling");

		fireEvent.click(
			within(region).getByRole("button", { name: ts("card.close") }),
		);

		await waitFor(() => expect(card("Peeling")).toBeNull());
		expect(selected()).toEqual([]);
		await waitFor(() => expect(document.activeElement).toBe(nameOf("Peeling")));
	});

	it("AC-0016-17 Esc closes the card and focuses the row's name", async () => {
		await open();
		await selectAndSee("Peeling");

		pressEsc();

		await waitFor(() => expect(card("Peeling")).toBeNull());
		expect(selected()).toEqual([]);
		await waitFor(() => expect(document.activeElement).toBe(nameOf("Peeling")));
	});

	// P-2: Esc closes an open menu, picker or dialog instead, and is left to the
	// browser in the search box; the next Esc closes the card.
	it.each([
		{
			where: "an open row menu",
			async raise() {
				return openRowMenu("Retorno");
			},
			gone: () => screen.queryByRole("menu"),
		},
		{
			where: "an open picker",
			async raise() {
				press(await pickerButton(ts("list.sort.label")));
				return screen.findByRole("menu");
			},
			gone: () => screen.queryByRole("menu"),
		},
		{
			where: "the delete dialog",
			async raise() {
				await rowAction("Retorno", ts("actions.delete"));
				return screen.findByRole("dialog");
			},
			gone: () => screen.queryByRole("dialog"),
		},
		{
			where: "the search box",
			async raise() {
				const box = searchBox();
				box.focus();
				return box;
			},
			gone: () => null,
		},
	])("AC-0016-17, AC-0020-29 Esc in $where does not close the card; the next Esc does (P-2, four cases)", async ({
		raise,
		gone,
	}) => {
		await open();
		await selectAndSee("Peeling");
		const inside = await raise();

		pressEsc(inside);

		await waitFor(() => expect(gone()).toBeNull());
		expect(card("Peeling")).toBeTruthy();
		expect(selected()).toEqual(["Peeling"]);

		pressEsc(document.body);

		await waitFor(() => expect(card("Peeling")).toBeNull());
		expect(selected()).toEqual([]);
	});

	it.each([
		{
			change: "the search",
			go: async () => typeSearch("pee"),
			back: async () => typeSearch(""),
		},
		{
			change: "the status",
			go: () => chooseStatus("Todos"),
			back: () => chooseStatus("Ativos"),
		},
		{
			change: "the template",
			go: () => choose(ts("list.filter.form"), "Estética"),
			back: () => choose(ts("list.filter.form"), ts("list.filter.allForms")),
		},
		{
			change: "the sort",
			go: () => choose(ts("list.sort.label"), "Nome (A–Z)"),
			back: () => choose(ts("list.sort.label"), ts("list.sort.form")),
		},
	])("AC-0016-18 changing $change closes the card, and changing it back does not reopen it (four cases)", async ({
		go,
		back,
	}) => {
		await open();
		await selectAndSee("Peeling");
		const before = listCalls().length;

		await go();

		await waitFor(() => expect(card("Peeling")).toBeNull());
		expect(selected()).toEqual([]);
		await waitFor(() => expect(listCalls().length).toBeGreaterThan(before));

		await back();

		await waitFor(() => expect(listing()).toContain("Retorno"));
		await waitFor(() => expect(listing()).toContain("Peeling"));
		expect(card("Peeling")).toBeNull();
		expect(selected()).toEqual([]);
	});

	it("AC-0016-25 Enter on the name selects and keeps focus; Enter again opens the page", async () => {
		const b = studio();
		await open(b);
		const name = nameOf("Peeling");
		name.focus();

		// a browser turns Enter on a button into a click
		fireEvent.keyDown(name, { key: "Enter" });
		fireEvent.click(name);

		await waitCard("Peeling");
		expect(selected()).toEqual(["Peeling"]);
		expect(document.activeElement).toBe(nameOf("Peeling"));
		expect(navigatedTo()).toEqual([]);

		fireEvent.keyDown(nameOf("Peeling"), { key: "Enter" });
		fireEvent.click(nameOf("Peeling"));

		expect(navigatedTo()).toEqual([pagePath(idOf(b, "Peeling"))]);
	});

	it("AC-0016-26 the name is announced as selected and the card is a region with the service's name", async () => {
		await open();
		expect(
			screen.getByRole("button", { name: "Peeling", pressed: false }),
		).toBeTruthy();

		select("Peeling");

		expect(
			await screen.findByRole("button", { name: "Peeling", pressed: true }),
		).toBeTruthy();
		expect(await waitCard("Peeling")).toBeTruthy();
	});

	it("AC-0016-27 opening a row's menu selects nothing", async () => {
		await open();

		const menu = await openRowMenu("Peeling");

		expect(
			within(menu).getByRole("menuitem", { name: "Arquivar" }),
		).toBeTruthy();
		expect(selected()).toEqual([]);
		expect(card("Peeling")).toBeNull();
		expect(navigatedTo()).toEqual([]);
	});
});

// ------------------------------------------------------------------ actions

describe("Actions", () => {
	it("AC-0016-19 archiving removes the row and its group, the total becomes 2, the card closes, and 'Desfazer' is offered", async () => {
		const b = studio();
		await open(b);
		await screen.findByText(total(3));
		await selectAndSee("Peeling");

		await rowAction("Peeling", "Arquivar");

		await waitFor(() => expect(screen.queryByText("Peeling")).toBeNull());
		expect(post(idOf(b, "Peeling"), "inactivate")).toHaveLength(1);
		expect(listing()).toEqual([
			"group Consulta 2",
			"Avaliação inicial",
			"Retorno",
		]);
		await screen.findByText(total(2));
		expect(card("Peeling")).toBeNull();
		expect(selected()).toEqual([]);
		await screen.findByText(ts("toast.archived"));
		expect(
			await screen.findByRole("button", { name: "Desfazer" }),
		).toBeTruthy();
	});

	it("AC-0016-20 a failed archive shows the error toast and keeps the row", async () => {
		const b = studio();
		await open(b);
		on("POST", `${servicePath(idOf(b, "Peeling"))}/inactivate`, () => ({
			status: 500,
			body: { error: "unexpected" },
		}));

		await rowAction("Peeling", "Arquivar");

		await screen.findByText(ts("inactivate.error"));
		expect(post(idOf(b, "Peeling"), "inactivate")).toHaveLength(1);
		expect(listing()).toContain("Peeling");
	});

	it("AC-0016-21 a 409 on archive reloads the list and says the status had changed", async () => {
		const b = studio();
		await open(b);
		// archived in another window, after this list was read
		const row = b.services.find((s) => s.name === "Peeling") as ServiceSummary;
		row.status = "inactive";
		const before = listCalls().length;

		await rowAction("Peeling", "Arquivar");

		await screen.findByText(ts("status.unchanged"));
		await waitFor(() => expect(listCalls().length).toBeGreaterThan(before));
		await waitFor(() => expect(screen.queryByText("Peeling")).toBeNull());
	});

	it("AC-0016-22 reactivating removes the row from 'Arquivados'", async () => {
		const b = backend(
			[avaliacao(), inConsulta("Laser antigo", { status: "inactive" })],
			[CONSULTA_T],
		);
		await open(b);
		await chooseStatus("Arquivados");
		await screen.findByText("Laser antigo");

		const menu = await openRowMenu("Laser antigo");
		expect(
			within(menu).queryByRole("menuitem", { name: "Arquivar" }),
		).toBeNull();
		press(await within(menu).findByRole("menuitem", { name: "Reativar" }));

		await waitFor(() => expect(screen.queryByText("Laser antigo")).toBeNull());
		await screen.findByText(ts("toast.reactivated"));
		expect(post(idOf(b, "Laser antigo"), "reactivate")).toHaveLength(1);
	});

	it("AC-0016-23 deleting with the typed name removes the row and stays on the list", async () => {
		const b = studio();
		await open(b);
		const id = idOf(b, "Peeling");

		await rowAction("Peeling", "Excluir");
		const dialog = await screen.findByRole("dialog");
		fireEvent.change(within(dialog).getByLabelText(ts("delete.confirmLabel")), {
			target: { value: "Peeling" },
		});
		press(within(dialog).getByRole("button", { name: "Excluir" }));

		await screen.findByText(ts("toast.deleted"));
		await waitFor(() => expect(screen.queryByText("Peeling")).toBeNull());
		expect(post(id, "delete")).toHaveLength(1);
		expect(post(id, "delete")[0]?.body).toEqual({ confirmName: "Peeling" });
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(navigatedTo()).toEqual([]);
		expect(listing()).toContain("Retorno");
	});

	it("AC-0016-24 'Excluir' on a service with history opens no dialog, sends nothing and offers 'Arquivar'", async () => {
		const b = backend(
			[avaliacao(), peeling({ hasHistory: true })],
			[CONSULTA_T, ESTETICA_T],
		);
		await open(b);
		const menu = await openRowMenu("Peeling");
		const item = await within(menu).findByRole("menuitem", { name: "Excluir" });
		const before = calls.length;

		press(item);

		await screen.findByText(ts("delete.hasHistory"));
		expect(screen.queryByRole("dialog")).toBeNull();
		expect(calls.length).toBe(before);
		expect(post(idOf(b, "Peeling"), "delete")).toHaveLength(0);
		expect(
			await screen.findByRole("button", { name: "Arquivar" }),
		).toBeTruthy();
	});
});

// -------------------------------------------------------------------- widths

describe("Widths", () => {
	it("AC-0016-28 on an 800 px screen a click on the row opens its page, with no card", async () => {
		const b = studio();
		setServicesScreen("tablet");
		await open(b);
		// the table shows, and its rows cannot be selected
		expect(screen.getByRole("columnheader", { name: "Serviço" })).toBeTruthy();
		expect(screen.queryAllByRole("button", { pressed: false })).toHaveLength(0);

		fireEvent.click(
			within(rowOf("Peeling")).getAllByRole("cell")[0] as HTMLElement,
		);

		expect(navigatedTo()).toEqual([pagePath(idOf(b, "Peeling"))]);
		expect(card("Peeling")).toBeNull();
		expect(selected()).toEqual([]);
		expect(
			screen.queryByRole("link", { name: ts("list.openPage") }),
		).toBeNull();
	});

	it("AC-0016-30 narrowing below 64rem and widening again leaves nothing selected", async () => {
		await open();
		await selectAndSee("Peeling");

		setServicesScreen("tablet");

		await waitFor(() => expect(card("Peeling")).toBeNull());
		expect(screen.getByRole("columnheader", { name: "Serviço" })).toBeTruthy();

		setServicesScreen("wide");

		await waitFor(() => expect(nameOf("Peeling")).toBeTruthy());
		expect(card("Peeling")).toBeNull();
		expect(selected()).toEqual([]);
		expect(
			screen.queryByRole("link", { name: ts("list.openPage") }),
		).toBeNull();
	});
});

// -------------------------------------------------------------------- states

describe("States", () => {
	it("AC-0016-35 a failed next page keeps the rows, the selection and the card", async () => {
		const rows = [
			peeling(),
			...Array.from({ length: 59 }, (_, i) =>
				serviceRow(`Sessão ${String(i).padStart(3, "0")}`, {
					formId: TERAPIA,
					formName: "Terapia",
				}),
			),
		];
		serveList((query) =>
			query.get("after") === null
				? listReply(rows.slice(0, 50), "c50", 60, formCountsOf(rows))
				: 500,
		);
		serveServiceTemplates([
			serviceTemplateSummary("Estética", { id: ESTETICA }),
			serviceTemplateSummary("Terapia", { id: TERAPIA }),
		]);
		renderServices(<ServicesList />);
		await screen.findByText("Peeling");
		await selectAndSee("Peeling");
		expect(dataRows()).toHaveLength(50);

		await scrollToEnd();

		await screen.findByText(ts("list.loadMoreError"));
		expect(dataRows()).toHaveLength(50);
		expect(selected()).toEqual(["Peeling"]);
		expect(card("Peeling")).toBeTruthy();
	});
});

// SPEC-0020: focus, the next opening and a service that is gone, for the delete
// dialog opened from a row's menu.
describe("SPEC-0020 the delete dialog opened from a row's menu", () => {
	/** A main region and a heading around the list, as the page has them. */
	async function openOnAPage(b: Backend) {
		serveBackend(b);
		serveServiceTemplates(
			b.templates.map((t) =>
				serviceTemplateSummary(t.name, { id: t.id, status: t.status }),
			),
		);
		renderServices(
			<main>
				<h1>Serviços</h1>
				<ServicesList />
			</main>,
		);
		await screen.findByText("Peeling");
	}

	/** A mouse press: focuses what it lands on, as a browser does. */
	function mousePress(target: HTMLElement) {
		fireEvent.pointerDown(target, { pointerType: "mouse", button: 0 });
		fireEvent.mouseDown(target, { button: 0 });
		target.focus();
		fireEvent.click(target, { detail: 1, button: 0 });
	}

	async function openDeleteFor(name: string) {
		mousePress(
			within(rowOf(name)).getByRole("button", { name: ts("actions.menu") }),
		);
		const menu = await screen.findByRole("menu");
		mousePress(await within(menu).findByRole("menuitem", { name: "Excluir" }));
		return screen.findByRole("dialog");
	}

	const dialogGone = () =>
		waitFor(() =>
			expect(screen.queryByRole("dialog", { hidden: true })).toBeNull(),
		);

	async function typeAndConfirm(dialog: HTMLElement, name: string) {
		fireEvent.change(within(dialog).getByLabelText(ts("delete.confirmLabel")), {
			target: { value: name },
		});
		press(within(dialog).getByRole("button", { name: "Excluir" }));
	}

	it("AC-0020-17 after a delete, focus is on the page heading once the row has left", async () => {
		await openOnAPage(studio());
		const dialog = await openDeleteFor("Peeling");

		await typeAndConfirm(dialog, "Peeling");

		await waitFor(() => expect(screen.queryByText("Peeling")).toBeNull());
		await dialogGone();
		await waitFor(() =>
			expect(document.activeElement).toBe(
				screen.getByRole("heading", { level: 1, name: "Serviços" }),
			),
		);
	});

	it("AC-0020-40 opened for another service, it acts on that service and the field is empty", async () => {
		const b = studio();
		const [peelingId, retornoId] = [idOf(b, "Peeling"), idOf(b, "Retorno")];
		await openOnAPage(b);
		const first = await openDeleteFor("Peeling");
		fireEvent.change(within(first).getByLabelText(ts("delete.confirmLabel")), {
			target: { value: "Pe" },
		});
		press(within(first).getByRole("button", { name: "Cancelar" }));

		// opened again at once, while the first one may still be leaving
		const second = await openDeleteFor("Retorno");

		expect(
			within(second).getByText(ts("delete.confirm", { name: "Retorno" })),
		).toBeTruthy();
		const typed = within(second).getByLabelText(
			ts("delete.confirmLabel"),
		) as HTMLInputElement;
		expect(typed.value).toBe("");
		await typeAndConfirm(second, "Retorno");
		await waitFor(() => expect(post(retornoId, "delete")).toHaveLength(1));
		expect(post(peelingId, "delete")).toHaveLength(0);
	});

	it("AC-0020-43 404 service.not-found closes the dialog and reloads the list", async () => {
		const b = studio();
		await openOnAPage(b);
		on("POST", `${servicePath(idOf(b, "Peeling"))}/delete`, {
			status: 404,
			body: { error: "service.not-found" },
		});
		const before = listCalls().length;
		const dialog = await openDeleteFor("Peeling");

		await typeAndConfirm(dialog, "Peeling");

		await dialogGone();
		await waitFor(() => expect(listCalls().length).toBeGreaterThan(before));
		expect(await screen.findByText(ts("delete.error"))).toBeTruthy();
	});
});
