// W-ctable: SPEC-0018 on a wide screen (at least 64rem): the table of clients,
// the selection and the details card, the row and card menus, and the widths.
// The BFF transport is faked by clients-harness; the page runs with the real
// adapter, the real Query client factory and the real messages, and the state
// behind the fake API is one `Backend`, so an inactivate or a delete shows in
// the next list read.
//
// Contracts these tests hold the page to, beyond the copy keys of §8:
// - the table has column headers; a client row has cells and a name control (a
//   button that carries `aria-pressed` when rows can be selected, a link when
//   they cannot);
// - the details card is a region named after the client;
// - a row's (and the card's) menu is a button named "Mais ações"
//   (clients.actions.menu), whose items are menu items;
// - a missing phone shows "—", announced with clients.list.noPhone (as text or
//   as a label).
import type { ClientSummary } from "@planici/schemas";
import {
	cleanup,
	fireEvent,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClientsList } from "@/app/[lang]/(private)/orgs/[tenant]/clients/_components/clients-list";
import {
	calls,
	callsTo,
	clientPath,
	clientRow,
	client as fullClient,
	listReply,
	navigatedTo,
	on,
	renderClients,
	resetApi,
	restoreClientsScreen,
	serveClientTemplates,
	serveList,
	setClientsScreen,
	setRoute,
	spyScrollTo,
	stubFetch,
	stubIntersection,
	summary,
	TENANT,
	tCommon,
	tc,
} from "./clients-harness";

vi.mock("axios", async (importOriginal) => {
	const mod = await importOriginal<typeof import("axios")>();
	const harness = await import("./clients-harness");
	harness.installAxiosAdapter(mod.default, mod.AxiosError);
	return mod;
});
vi.mock("@/i18n/navigation", async () =>
	(await import("./clients-harness")).i18nNavigationMock(),
);
vi.mock("next/navigation", async () =>
	(await import("./clients-harness")).nextNavigationMock(),
);

let io: ReturnType<typeof stubIntersection>;
let scrollTo: ReturnType<typeof spyScrollTo>;

beforeEach(() => {
	resetApi();
	stubFetch();
	setRoute({});
	io = stubIntersection();
	scrollTo = spyScrollTo();
	setClientsScreen("wide");
});
afterEach(() => {
	cleanup();
	scrollTo.mockRestore();
	vi.unstubAllGlobals();
	restoreClientsScreen();
});

// ------------------------------------------------------------------ fixtures
// The clients of §10: "Ana Souza" and "Carla Dias" of "Anamnese" (version 2, 9
// custom fields), "Bruno Lima" of "Cliente" (version 1, no custom field, no
// phone). None has history.

const ANAMNESE = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const CLIENTE = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

const inAnamnese = (name: string, over: Partial<ClientSummary> = {}) =>
	clientRow(name, {
		formId: ANAMNESE,
		formName: "Anamnese",
		formVersion: 2,
		customFieldCount: 9,
		...over,
	});
const inCliente = (name: string, over: Partial<ClientSummary> = {}) =>
	clientRow(name, {
		formId: CLIENTE,
		formName: "Cliente",
		formVersion: 1,
		customFieldCount: 0,
		...over,
	});

const ana = () =>
	inAnamnese("Ana Souza", {
		email: "ana@example.com",
		phone: "11987654321",
	});
const carla = () =>
	inAnamnese("Carla Dias", {
		email: "carla@example.com",
		phone: "11912345678",
	});
const bruno = () =>
	inCliente("Bruno Lima", { email: "bruno@example.com", phone: null });
const lia = () =>
	inCliente("Lia Prado", { email: "lia@example.com", status: "inactive" });

// ------------------------------------------------------------- fake backend

type Backend = {
	/** Mutable: the lifecycle routes change it. */
	clients: ClientSummary[];
	/** Ids whose delete answers 409 `client.has-history` (history linked after the list was read). */
	historyOnDelete: Set<string>;
};

const backend = (clients: ClientSummary[]): Backend => ({
	clients,
	historyOnDelete: new Set(),
});

const fold = (text: string) =>
	text.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("pt-BR");
const compare = (a: string, b: string) => {
	const [x, y] = [fold(a), fold(b)];
	return x < y ? -1 : x > y ? 1 : 0;
};

function serveBackend(b: Backend) {
	on("GET", "/api/clients", (call) => {
		const { query } = call;
		const status = query.get("status") ?? "active";
		const formId = query.get("formId");
		const q = query.get("q");
		const sort = query.get("sort") ?? "name";
		let rows = b.clients.filter(
			(c) =>
				status === "all" ||
				c.status === (status === "inactive" ? "inactive" : "active"),
		);
		if (formId) rows = rows.filter((c) => c.formId === formId);
		if (q) rows = rows.filter((c) => fold(c.name).includes(fold(q)));
		rows = [...rows].sort((x, y) => {
			if (sort === "-name") return compare(y.name, x.name);
			if (sort === "-updatedAt") return y.updatedAt.localeCompare(x.updatedAt);
			return compare(x.name, y.name);
		});
		const after = query.get("after");
		const start = after === null ? 0 : Number(after.slice(1));
		const limit = Number(query.get("limit") ?? 50);
		const end = Math.min(start + limit, rows.length);
		return {
			status: 200,
			body: listReply(
				rows.slice(start, end),
				end < rows.length ? `c${end}` : null,
				rows.length,
			),
		};
	});

	for (const { id } of b.clients) {
		const find = () => b.clients.find((c) => c.id === id);
		const gone = { status: 404, body: { error: "client.not-found" } };
		const full = (row: ClientSummary) =>
			fullClient({
				id: row.id,
				name: row.name,
				email: row.email,
				phone: row.phone,
				status: row.status,
				hasHistory: row.hasHistory,
			});

		for (const [action, from, to] of [
			["inactivate", "active", "inactive"],
			["reactivate", "inactive", "active"],
		] as const) {
			on("POST", `${clientPath(id)}/${action}`, () => {
				const row = find();
				if (!row) return gone;
				if (row.status !== from)
					return { status: 409, body: { error: "client.status-unchanged" } };
				row.status = to;
				row.updatedAt = new Date().toISOString();
				return { status: 200, body: full(row) };
			});
		}

		on("POST", `${clientPath(id)}/delete`, (call) => {
			const row = find();
			if (!row) return gone;
			const typed = (call.body as { confirmName?: string } | undefined)
				?.confirmName;
			if (typed?.trim() !== row.name)
				return { status: 400, body: { error: "deleteConfirmation.required" } };
			if (row.hasHistory || b.historyOnDelete.has(id)) {
				row.hasHistory = true;
				return { status: 409, body: { error: "client.has-history" } };
			}
			b.clients.splice(b.clients.indexOf(row), 1);
			return { status: 204 };
		});
	}
}

const studio = () => backend([ana(), bruno(), carla()]);

/** Serves the backend and the templates behind the Modelo control, then mounts /clients. */
async function open(b: Backend = studio(), wait?: string) {
	serveBackend(b);
	serveClientTemplates([
		summary({ id: ANAMNESE, name: "Anamnese" }),
		summary({ id: CLIENTE, name: "Cliente" }),
	]);
	const view = renderClients(<ClientsList />);
	await screen.findByText(
		wait ?? b.clients.find((c) => c.status === "active")?.name ?? "",
	);
	return view;
}

const idOf = (b: Backend, name: string) => {
	const row = b.clients.find((c) => c.name === name);
	if (!row) throw new Error(`no client ${name}`);
	return row.id;
};
const pagePath = (id: string) => `/orgs/${TENANT}/clients/${id}`;

// ------------------------------------------------------------------ helpers

const press = (target: Element) => {
	fireEvent.pointerDown(target);
	fireEvent.click(target);
};

const plain = (text: string | null | undefined) =>
	(text ?? "").replace(/\s+/g, " ").trim();

/** The texts of an element's leaves, in order: badges and fields, no wrappers. */
const leafTexts = (el: HTMLElement) =>
	Array.from(el.querySelectorAll("*"))
		.filter((e) => e.children.length === 0)
		.map((e) => (e.textContent ?? "").trim())
		.filter((text) => text !== "");

/** The table row that shows the client's name. */
function rowOf(name: string): HTMLElement {
	const row = screen
		.queryAllByRole("row")
		.find((r) => !r.closest("thead") && within(r).queryByText(name));
	if (!row) throw new Error(`no row for ${name}`);
	return row;
}

const listCalls = () => callsTo("GET", "/api/clients");
const post = (id: string, action: string) =>
	callsTo("POST", `${clientPath(id)}/${action}`);
const total = (count: number) => tc("list.count", { count });

const nameControl = (row: HTMLElement): HTMLElement | undefined =>
	[
		...within(row).queryAllByRole("button"),
		...within(row).queryAllByRole("link"),
	].sort((a, b) =>
		a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
	)[0];

const dataRows = () =>
	screen
		.queryAllByRole("row")
		.filter((row) => within(row).queryAllByRole("cell").length > 0);
/** The names of the body rows, in order; a row with no cell (a group row) shows as "group <text>". */
function listing(): string[] {
	return screen.queryAllByRole("row").flatMap((row) => {
		if (row.closest("thead")) return [];
		if (within(row).queryAllByRole("cell").length === 0)
			return [`group ${plain(row.textContent)}`];
		return [nameControl(row)?.textContent?.trim() ?? ""];
	});
}

/** The name control of a client's row. */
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

const searchBox = () => screen.getByLabelText(tc("list.search"));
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
	press(within(rowOf(name)).getByRole("button", { name: tc("actions.menu") }));
	return screen.findByRole("menu");
}
async function rowAction(name: string, action: string) {
	const menu = await openRowMenu(name);
	press(await within(menu).findByRole("menuitem", { name: action }));
}
async function cardAction(region: HTMLElement, action: string) {
	press(within(region).getByRole("button", { name: tc("actions.menu") }));
	const menu = await screen.findByRole("menu");
	press(await within(menu).findByRole("menuitem", { name: action }));
}
const menuItems = (menu: HTMLElement) =>
	within(menu)
		.getAllByRole("menuitem")
		.map((el) => el.textContent?.trim());

/** Chooses "Inativar", then confirms in the dialog. */
async function confirmInactivate() {
	const dialog = await screen.findByRole("dialog");
	press(
		within(dialog).getByRole("button", {
			name: tc("inactivate.confirmButton"),
		}),
	);
}
/** Types the name in the open delete dialog and confirms. */
async function typeAndDelete(name: string) {
	const dialog = await screen.findByRole("dialog");
	fireEvent.change(within(dialog).getByLabelText(tc("delete.confirmLabel")), {
		target: { value: name },
	});
	press(within(dialog).getByRole("button", { name: tc("delete.action") }));
}

const scrollToEnd = () => waitFor(() => expect(io.revealLast()).toBe(true));
const pressEsc = (target?: Element | null) =>
	fireEvent.keyDown(target ?? document.activeElement ?? document.body, {
		key: "Escape",
		code: "Escape",
	});

// -------------------------------------------------------------------- table

describe("Table", () => {
	it("AC-0018-01 shows the columns Cliente, E-mail, Telefone and Modelo, and the row's values with no initials", async () => {
		await open();

		for (const name of ["Cliente", "E-mail", "Telefone", "Modelo"]) {
			expect(screen.getByRole("columnheader", { name })).toBeTruthy();
		}
		const texts = leafTexts(rowOf("Ana Souza")).map(plain);
		expect(texts).toContain("ana@example.com");
		expect(texts).toContain("(11) 98765-4321");
		expect(texts).toContain("Anamnese");
		expect(texts).not.toContain("AS");
	});

	it("AC-0018-02 a client without a phone shows '—', announced 'Sem telefone'", async () => {
		await open();

		const row = rowOf("Bruno Lima");

		const cells = within(row).getAllByRole("cell");
		const phoneColumn = screen
			.getAllByRole("columnheader")
			.findIndex((h) => plain(h.textContent) === "Telefone");
		expect(plain(cells[phoneColumn]?.textContent)).toContain("—");
		expect(tc("list.noPhone")).toBe("Sem telefone");
		expect(
			within(row).queryByLabelText(tc("list.noPhone")) ??
				within(row).queryByText(tc("list.noPhone")),
		).toBeTruthy();
		// a client with a phone has no such announcement
		expect(
			within(rowOf("Ana Souza")).queryByText(tc("list.noPhone")),
		).toBeNull();
		expect(
			within(rowOf("Ana Souza")).queryByLabelText(tc("list.noPhone")),
		).toBeNull();
	});

	it("AC-0018-03 opens under 'Nome (A–Z)' with no group rows", async () => {
		await open();

		expect(listing()).toEqual(["Ana Souza", "Bruno Lima", "Carla Dias"]);
		const sort = await pickerButton(tc("list.sort.label"));
		expect(plain(sort.textContent)).toContain(tc("list.sort.nameAsc"));
		expect(tc("list.sort.nameAsc")).toBe("Nome (A–Z)");
	});

	it("AC-0018-04 only the inactive client has 'Inativo', after its name, under 'Todos'", async () => {
		await open(backend([ana(), bruno(), carla(), lia()]));

		await chooseStatus("Todos");

		await screen.findByText("Lia Prado");
		expect(tc("list.inactiveBadge")).toBe("Inativo");
		const texts = leafTexts(rowOf("Lia Prado"));
		expect(texts).toContain(tc("list.inactiveBadge"));
		expect(texts.indexOf(tc("list.inactiveBadge"))).toBeGreaterThan(
			texts.indexOf("Lia Prado"),
		);
		for (const name of ["Ana Souza", "Bruno Lima", "Carla Dias"]) {
			expect(leafTexts(rowOf(name))).not.toContain(tc("list.inactiveBadge"));
		}
	});

	it("AC-0018-05 starts again from 'Nome (A–Z)', 'Ativos' and nothing selected when reopened", async () => {
		const first = await open(backend([ana(), bruno(), carla(), lia()]));
		await choose(tc("list.sort.label"), tc("list.sort.nameDesc"));
		await chooseStatus("Todos");
		await waitFor(() =>
			expect(listing()).toEqual([
				"Lia Prado",
				"Carla Dias",
				"Bruno Lima",
				"Ana Souza",
			]),
		);
		await selectAndSee("Carla Dias");

		first.unmount();
		renderClients(<ClientsList />);

		await screen.findByText("Ana Souza");
		const sort = await pickerButton(tc("list.sort.label"));
		expect(plain(sort.textContent)).toContain(tc("list.sort.nameAsc"));
		expect(
			(
				screen.getByRole("radio", {
					name: tc("list.status.active"),
				}) as HTMLInputElement
			).checked,
		).toBe(true);
		expect(listing()).toEqual(["Ana Souza", "Bruno Lima", "Carla Dias"]);
		expect(selected()).toEqual([]);
		expect(card("Carla Dias")).toBeNull();
	});
});

// ---------------------------------------------------------- selection and card

describe("Selection and card", () => {
	it("AC-0018-06 a first click selects the row, opens the card and does not navigate", async () => {
		await open();
		expect(selected()).toEqual([]);
		expect(card("Ana Souza")).toBeNull();

		select("Ana Souza");

		expect(selected()).toEqual(["Ana Souza"]);
		expect(
			within(rowOf("Ana Souza")).getByRole("link", {
				name: tc("list.openPage"),
			}),
		).toBeTruthy();
		await waitCard("Ana Souza");
		expect(navigatedTo()).toEqual([]);
		// only the selected row has the link
		expect(
			within(rowOf("Carla Dias")).queryByRole("link", {
				name: tc("list.openPage"),
			}),
		).toBeNull();
	});

	it("AC-0018-07 the card shows name, template and version, e-mail, phone and 9 more fields", async () => {
		await open();

		select("Ana Souza");

		const text = plain((await waitCard("Ana Souza")).textContent);
		expect(text).toContain("Ana Souza");
		expect(text).toContain("Anamnese · Versão 2");
		expect(text).toContain("ana@example.com");
		expect(text).toContain("(11) 98765-4321");
		expect(text).toContain("Mais 9 campos na página do cliente");
	});

	it("AC-0018-08 the card shows '—' for no phone and nothing about more fields when there are none", async () => {
		await open();

		select("Bruno Lima");

		const region = await waitCard("Bruno Lima");
		expect(plain(region.textContent)).toContain("Cliente · Versão 1");
		expect(plain(region.textContent)).toContain("—");
		expect(within(region).queryByText(/na página do cliente/)).toBeNull();
		expect(within(region).queryByText(/campo/)).toBeNull();
	});

	it("AC-0018-09 the card says 'Mais 1 campo' for one", async () => {
		await open(
			backend([inAnamnese("Dora Neves", { customFieldCount: 1 }), bruno()]),
		);

		select("Dora Neves");

		const region = await waitCard("Dora Neves");
		expect(plain(region.textContent)).toContain(
			"Mais 1 campo na página do cliente",
		);
		expect(plain(region.textContent)).not.toContain("campos");
	});

	it("AC-0018-10 a click on the selected row opens its page", async () => {
		const b = studio();
		await open(b);
		await selectAndSee("Ana Souza");
		expect(navigatedTo()).toEqual([]);

		fireEvent.click(nameOf("Ana Souza"));

		expect(navigatedTo()).toEqual([pagePath(idOf(b, "Ana Souza"))]);
	});

	it("AC-0018-11 'Abrir página' on the card leads to the page", async () => {
		const b = studio();
		await open(b);
		const region = await selectAndSee("Ana Souza");

		const link = within(region).getByRole("link", {
			name: tc("list.openPage"),
		});

		expect(link.getAttribute("href")).toBe(pagePath(idOf(b, "Ana Souza")));
	});

	it("AC-0018-12 'Editar' on the card leads to the edit page", async () => {
		const b = studio();
		await open(b);
		const region = await selectAndSee("Ana Souza");

		const link = within(region).getByRole("link", { name: tc("form.edit") });

		expect(link.getAttribute("href")).toBe(
			`${pagePath(idOf(b, "Ana Souza"))}/edit`,
		);
	});

	it("AC-0018-13 a click on another row moves the selection and the card", async () => {
		await open();
		await selectAndSee("Ana Souza");

		select("Carla Dias");

		await waitCard("Carla Dias");
		expect(selected()).toEqual(["Carla Dias"]);
		expect(card("Ana Souza")).toBeNull();
		expect(navigatedTo()).toEqual([]);
	});

	it("AC-0018-14 the close control closes the card and focuses the row's name", async () => {
		await open();
		const region = await selectAndSee("Ana Souza");

		fireEvent.click(
			within(region).getByRole("button", { name: tc("card.close") }),
		);

		await waitFor(() => expect(card("Ana Souza")).toBeNull());
		expect(selected()).toEqual([]);
		await waitFor(() =>
			expect(document.activeElement).toBe(nameOf("Ana Souza")),
		);
		expect(tc("card.close")).toBe("Fechar detalhes");
	});

	it("AC-0018-15 Esc closes the card and focuses the row's name", async () => {
		await open();
		await selectAndSee("Ana Souza");

		pressEsc();

		await waitFor(() => expect(card("Ana Souza")).toBeNull());
		expect(selected()).toEqual([]);
		await waitFor(() =>
			expect(document.activeElement).toBe(nameOf("Ana Souza")),
		);
	});

	// R8: Esc closes an open menu, picker or dialog instead, and is left to the
	// browser in the search box; the next Esc closes the card.
	it.each([
		{
			where: "an open row menu",
			async raise() {
				return openRowMenu("Carla Dias");
			},
			gone: () => screen.queryByRole("menu"),
		},
		{
			where: "an open picker",
			async raise() {
				press(await pickerButton(tc("list.sort.label")));
				return screen.findByRole("menu");
			},
			gone: () => screen.queryByRole("menu"),
		},
		{
			where: "the delete dialog",
			async raise() {
				await rowAction("Carla Dias", tc("actions.delete"));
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
	])("AC-0018-15 Esc in $where does not close the card; the next Esc does (four cases)", async ({
		raise,
		gone,
	}) => {
		await open();
		await selectAndSee("Ana Souza");
		const inside = await raise();

		pressEsc(inside);

		await waitFor(() => expect(gone()).toBeNull());
		expect(card("Ana Souza")).toBeTruthy();
		expect(selected()).toEqual(["Ana Souza"]);

		pressEsc(document.body);

		await waitFor(() => expect(card("Ana Souza")).toBeNull());
		expect(selected()).toEqual([]);
	});

	it.each([
		{
			change: "the search",
			go: async () => typeSearch("ana"),
			back: async () => typeSearch(""),
		},
		{
			change: "the status",
			go: () => chooseStatus("Todos"),
			back: () => chooseStatus("Ativos"),
		},
		{
			change: "the template",
			go: () => choose(tc("list.filter.form"), "Cliente"),
			back: () => choose(tc("list.filter.form"), tc("list.filter.allForms")),
		},
		{
			change: "the sort",
			go: () => choose(tc("list.sort.label"), tc("list.sort.nameDesc")),
			back: () => choose(tc("list.sort.label"), tc("list.sort.nameAsc")),
		},
	])("AC-0018-16 changing $change closes the card, and changing it back does not reopen it (four cases)", async ({
		go,
		back,
	}) => {
		await open();
		await selectAndSee("Ana Souza");
		const before = listCalls().length;

		await go();

		await waitFor(() => expect(card("Ana Souza")).toBeNull());
		expect(selected()).toEqual([]);
		await waitFor(() => expect(listCalls().length).toBeGreaterThan(before));

		await back();

		await waitFor(() => expect(listing()).toContain("Carla Dias"));
		await waitFor(() => expect(listing()).toContain("Ana Souza"));
		expect(card("Ana Souza")).toBeNull();
		expect(selected()).toEqual([]);
	});

	it("AC-0018-17 the card of an inactive client shows 'Inativo'", async () => {
		await open(backend([ana(), lia()]));
		await chooseStatus("Todos");
		await screen.findByText("Lia Prado");

		select("Lia Prado");

		const region = await waitCard("Lia Prado");
		expect(within(region).getByText(tc("list.inactiveBadge"))).toBeTruthy();
	});

	it("AC-0018-28 opening a row's menu selects nothing", async () => {
		await open();

		const menu = await openRowMenu("Ana Souza");

		expect(
			within(menu).getByRole("menuitem", { name: tc("actions.inactivate") }),
		).toBeTruthy();
		expect(selected()).toEqual([]);
		expect(card("Ana Souza")).toBeNull();
		expect(navigatedTo()).toEqual([]);
	});
});

// ------------------------------------------------------------------ actions

describe("Actions", () => {
	it("AC-0018-18 the row menus offer 'Inativar'/'Excluir' and 'Reativar'/'Excluir'", async () => {
		await open(backend([ana(), lia()]));
		await chooseStatus("Todos");
		await screen.findByText("Lia Prado");

		const activeMenu = await openRowMenu("Ana Souza");
		expect(menuItems(activeMenu)).toEqual(["Inativar", "Excluir"]);
		pressEsc(activeMenu);
		await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());

		const inactiveMenu = await openRowMenu("Lia Prado");
		expect(menuItems(inactiveMenu)).toEqual(["Reativar", "Excluir"]);
	});

	it("AC-0018-19 'Inativar' opens the confirmation and sends nothing yet", async () => {
		const b = studio();
		await open(b);
		await selectAndSee("Ana Souza");

		await rowAction("Ana Souza", tc("actions.inactivate"));

		const dialog = await screen.findByRole("dialog");
		expect(
			within(dialog).getByText(tc("inactivate.confirm", { name: "Ana Souza" })),
		).toBeTruthy();
		expect(post(idOf(b, "Ana Souza"), "inactivate")).toHaveLength(0);
	});

	it("AC-0018-20 confirming removes the row, the total becomes 2, the card closes, and the toast has no 'Desfazer'", async () => {
		const b = studio();
		await open(b);
		await screen.findByText(total(3));
		await selectAndSee("Ana Souza");

		await rowAction("Ana Souza", tc("actions.inactivate"));
		await confirmInactivate();

		await waitFor(() => expect(screen.queryByText("Ana Souza")).toBeNull());
		expect(post(idOf(b, "Ana Souza"), "inactivate")).toHaveLength(1);
		expect(listing()).toEqual(["Bruno Lima", "Carla Dias"]);
		await screen.findByText(total(2));
		expect(card("Ana Souza")).toBeNull();
		expect(selected()).toEqual([]);
		await screen.findByText(tc("toast.inactivated"));
		expect(screen.queryByRole("button", { name: "Desfazer" })).toBeNull();
	});

	it("AC-0018-21 cancelling the confirmation sends nothing", async () => {
		const b = studio();
		await open(b);
		await rowAction("Ana Souza", tc("actions.inactivate"));
		const dialog = await screen.findByRole("dialog");

		press(within(dialog).getByRole("button", { name: tCommon("cancel") }));

		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(post(idOf(b, "Ana Souza"), "inactivate")).toHaveLength(0);
		expect(listing()).toContain("Ana Souza");
		expect(leafTexts(rowOf("Ana Souza"))).not.toContain(
			tc("list.inactiveBadge"),
		);
	});

	it("AC-0018-22 a failed inactivate shows the error toast and keeps the row", async () => {
		const b = studio();
		await open(b);
		on("POST", `${clientPath(idOf(b, "Ana Souza"))}/inactivate`, {
			status: 500,
			body: { error: "unexpected" },
		});

		await rowAction("Ana Souza", tc("actions.inactivate"));
		await confirmInactivate();

		await screen.findByText(tc("inactivate.error"));
		expect(post(idOf(b, "Ana Souza"), "inactivate")).toHaveLength(1);
		// the confirmation stays open over the list (SPEC-0020 R11)
		press(
			within(screen.getByRole("dialog")).getByRole("button", {
				name: tCommon("cancel"),
			}),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(listing()).toContain("Ana Souza");
	});

	it("AC-0018-23 a 409 on inactivate reloads the list and says the status had changed", async () => {
		const b = studio();
		await open(b);
		// inactivated in another window, after this list was read
		const row = b.clients.find((c) => c.name === "Ana Souza") as ClientSummary;
		row.status = "inactive";
		const before = listCalls().length;

		await rowAction("Ana Souza", tc("actions.inactivate"));
		await confirmInactivate();

		await screen.findByText(tc("status.unchanged"));
		await waitFor(() => expect(listCalls().length).toBeGreaterThan(before));
		await waitFor(() => expect(screen.queryByText("Ana Souza")).toBeNull());
	});

	it("AC-0018-24 reactivating asks nothing and removes the row from 'Inativos'", async () => {
		const b = backend([ana(), lia()]);
		await open(b);
		await chooseStatus("Inativos");
		await screen.findByText("Lia Prado");

		const menu = await openRowMenu("Lia Prado");
		expect(
			within(menu).queryByRole("menuitem", { name: tc("actions.inactivate") }),
		).toBeNull();
		press(
			await within(menu).findByRole("menuitem", {
				name: tc("actions.reactivate"),
			}),
		);

		await waitFor(() => expect(screen.queryByText("Lia Prado")).toBeNull());
		expect(screen.queryByRole("dialog")).toBeNull();
		await screen.findByText(tc("toast.reactivated"));
		expect(post(idOf(b, "Lia Prado"), "reactivate")).toHaveLength(1);
	});

	it("AC-0018-25 deleting with the typed name removes the row and stays on the list", async () => {
		const b = studio();
		await open(b);
		const id = idOf(b, "Ana Souza");

		await rowAction("Ana Souza", tc("actions.delete"));
		await typeAndDelete("Ana Souza");

		await screen.findByText(tc("toast.deleted"));
		await waitFor(() => expect(screen.queryByText("Ana Souza")).toBeNull());
		expect(post(id, "delete")).toHaveLength(1);
		expect(post(id, "delete")[0]?.body).toEqual({ confirmName: "Ana Souza" });
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(navigatedTo()).toEqual([]);
		expect(listing()).toContain("Carla Dias");
	});

	it("AC-0018-26 'Excluir' of a client with history is disabled, described by the hint, and opens nothing", async () => {
		const b = backend([
			ana(),
			inAnamnese("Marina Alves", { hasHistory: true }),
		]);
		await open(b);
		const menu = await openRowMenu("Marina Alves");
		const item = await within(menu).findByRole("menuitem", {
			name: tc("actions.delete"),
			description: tc("delete.hasHistory"),
		});
		expect(item.getAttribute("aria-disabled")).toBe("true");
		const before = calls.length;

		press(item);

		expect(screen.queryByRole("dialog")).toBeNull();
		expect(calls.length).toBe(before);
		expect(post(idOf(b, "Marina Alves"), "delete")).toHaveLength(0);
		// a client without history has no such hint on its "Excluir"
		pressEsc(menu);
		await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
		const other = await openRowMenu("Ana Souza");
		expect(
			within(other)
				.getByRole("menuitem", { name: tc("actions.delete") })
				.getAttribute("aria-disabled"),
		).not.toBe("true");
	});

	it("AC-0018-27 a 409 has-history on delete closes the dialog, reloads, disables 'Excluir' and shows the hint", async () => {
		const b = studio();
		await open(b);
		b.historyOnDelete.add(idOf(b, "Ana Souza"));
		await rowAction("Ana Souza", tc("actions.delete"));
		const before = listCalls().length;

		await typeAndDelete("Ana Souza");

		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await screen.findByText(tc("delete.hasHistory"));
		await waitFor(() => expect(listCalls().length).toBeGreaterThan(before));
		expect(listing()).toContain("Ana Souza");
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		const menu = await openRowMenu("Ana Souza");
		const item = await within(menu).findByRole("menuitem", {
			name: tc("actions.delete"),
			description: tc("delete.hasHistory"),
		});
		expect(item.getAttribute("aria-disabled")).toBe("true");
	});

	it("AC-0018-45 inactivating under 'Todos' keeps the row, shows 'Inativo' in row and card, offers 'Reativar', total stays 3", async () => {
		const b = studio();
		await open(b);
		await chooseStatus("Todos");
		await screen.findByText(total(3));
		await selectAndSee("Ana Souza");

		await rowAction("Ana Souza", tc("actions.inactivate"));
		await confirmInactivate();

		await waitFor(() =>
			expect(leafTexts(rowOf("Ana Souza"))).toContain(tc("list.inactiveBadge")),
		);
		expect(post(idOf(b, "Ana Souza"), "inactivate")).toHaveLength(1);
		await waitFor(() =>
			expect(
				within(screen.getByRole("region", { name: "Ana Souza" })).getByText(
					tc("list.inactiveBadge"),
				),
			).toBeTruthy(),
		);
		expect(selected()).toEqual(["Ana Souza"]);
		expect(screen.getByText(total(3))).toBeTruthy();
		const menu = await openRowMenu("Ana Souza");
		expect(menuItems(menu)).toEqual(["Reativar", "Excluir"]);
	});

	it("AC-0018-46 the card's menu offers the row menu's items", async () => {
		await open();
		const region = await selectAndSee("Ana Souza");

		press(within(region).getByRole("button", { name: tc("actions.menu") }));

		const cardMenu = await screen.findByRole("menu");
		expect(menuItems(cardMenu)).toEqual(["Inativar", "Excluir"]);
	});

	it("AC-0018-47 deleting from the card closes it and removes the row", async () => {
		const b = studio();
		await open(b);
		const id = idOf(b, "Ana Souza");
		const region = await selectAndSee("Ana Souza");

		await cardAction(region, tc("actions.delete"));
		await typeAndDelete("Ana Souza");

		await screen.findByText(tc("toast.deleted"));
		await waitFor(() => expect(card("Ana Souza")).toBeNull());
		await waitFor(() => expect(screen.queryByText("Ana Souza")).toBeNull());
		expect(selected()).toEqual([]);
		expect(post(id, "delete")).toHaveLength(1);
		expect(navigatedTo()).toEqual([]);
	});

	it("AC-0018-48 a failed reactivate shows the error toast and keeps the row inactive", async () => {
		const b = backend([ana(), lia()]);
		await open(b);
		await chooseStatus("Inativos");
		await screen.findByText("Lia Prado");
		on("POST", `${clientPath(idOf(b, "Lia Prado"))}/reactivate`, {
			status: 500,
			body: { error: "unexpected" },
		});

		await rowAction("Lia Prado", tc("actions.reactivate"));

		await screen.findByText(tc("reactivate.error"));
		expect(post(idOf(b, "Lia Prado"), "reactivate")).toHaveLength(1);
		expect(listing()).toContain("Lia Prado");
		expect(leafTexts(rowOf("Lia Prado"))).toContain(tc("list.inactiveBadge"));
	});

	it("AC-0018-49 a failed delete shows the error toast and keeps the row", async () => {
		const b = studio();
		await open(b);
		on("POST", `${clientPath(idOf(b, "Ana Souza"))}/delete`, {
			status: 500,
			body: { error: "unexpected" },
		});

		await rowAction("Ana Souza", tc("actions.delete"));
		await typeAndDelete("Ana Souza");

		await screen.findByText(tc("delete.error"));
		expect(post(idOf(b, "Ana Souza"), "delete")).toHaveLength(1);
		// the dialog stays open after a failure; the list behind it is checked
		// once it is closed
		const dialog = screen.getByRole("dialog");
		press(within(dialog).getByRole("button", { name: tCommon("cancel") }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(listing()).toContain("Ana Souza");
		expect(navigatedTo()).toEqual([]);
	});
});

// ------------------------------------------------- keyboard and assistive tech

describe("Keyboard and assistive technology", () => {
	it("AC-0018-29 Enter on the name selects and keeps focus; Enter again opens the page", async () => {
		const b = studio();
		await open(b);
		const name = nameOf("Ana Souza");
		name.focus();

		// a browser turns Enter on a button into a click
		fireEvent.keyDown(name, { key: "Enter" });
		fireEvent.click(name);

		await waitCard("Ana Souza");
		expect(selected()).toEqual(["Ana Souza"]);
		expect(document.activeElement).toBe(nameOf("Ana Souza"));
		expect(navigatedTo()).toEqual([]);

		fireEvent.keyDown(nameOf("Ana Souza"), { key: "Enter" });
		fireEvent.click(nameOf("Ana Souza"));

		expect(navigatedTo()).toEqual([pagePath(idOf(b, "Ana Souza"))]);
	});

	it("AC-0018-30 the name exposes its selected state and the card is a region named after the client", async () => {
		await open();
		expect(
			screen.getByRole("button", { name: "Ana Souza", pressed: false }),
		).toBeTruthy();

		select("Ana Souza");

		expect(
			await screen.findByRole("button", { name: "Ana Souza", pressed: true }),
		).toBeTruthy();
		expect(await waitCard("Ana Souza")).toBeTruthy();
	});
});

// -------------------------------------------------------------------- widths

describe("Widths", () => {
	it("AC-0018-31 on an 800 px screen a click on the row opens its page, with no card", async () => {
		const b = studio();
		setClientsScreen("tablet");
		await open(b);
		// the table shows, and its rows cannot be selected
		expect(screen.getByRole("columnheader", { name: "Cliente" })).toBeTruthy();
		expect(screen.queryAllByRole("button", { pressed: false })).toHaveLength(0);

		fireEvent.click(
			within(rowOf("Ana Souza")).getAllByRole("cell")[0] as HTMLElement,
		);

		expect(navigatedTo()).toEqual([pagePath(idOf(b, "Ana Souza"))]);
		expect(card("Ana Souza")).toBeNull();
		expect(selected()).toEqual([]);
		expect(
			screen.queryByRole("link", { name: tc("list.openPage") }),
		).toBeNull();
	});

	it("AC-0018-33 narrowing below 64rem and widening again leaves nothing selected", async () => {
		await open();
		await selectAndSee("Ana Souza");

		setClientsScreen("tablet");

		await waitFor(() => expect(card("Ana Souza")).toBeNull());
		expect(screen.getByRole("columnheader", { name: "Cliente" })).toBeTruthy();

		setClientsScreen("wide");

		await waitFor(() => expect(nameOf("Ana Souza")).toBeTruthy());
		expect(card("Ana Souza")).toBeNull();
		expect(selected()).toEqual([]);
		expect(
			screen.queryByRole("link", { name: tc("list.openPage") }),
		).toBeNull();
	});
});

// -------------------------------------------------------------------- states

describe("States", () => {
	it("AC-0018-38 a failed next page keeps the rows, the selection and the card", async () => {
		const rows = [
			ana(),
			...Array.from({ length: 59 }, (_, i) =>
				inCliente(`Sessão ${String(i).padStart(3, "0")}`),
			),
		];
		serveList((query) =>
			query.get("after") === null
				? listReply(rows.slice(0, 50), "c50", 60)
				: 500,
		);
		serveClientTemplates([]);
		renderClients(<ClientsList />);
		await screen.findByText("Ana Souza");
		await selectAndSee("Ana Souza");
		expect(dataRows()).toHaveLength(50);

		await scrollToEnd();

		await screen.findByText(tc("list.loadMoreError"));
		expect(dataRows()).toHaveLength(50);
		expect(selected()).toEqual(["Ana Souza"]);
		expect(card("Ana Souza")).toBeTruthy();
	});
});

// SPEC-0020: focus and the next opening of the delete dialog, from a row's menu.
describe("SPEC-0020 the dialogs opened from a row's menu", () => {
	/** A main region around the list, which has the page's heading. */
	async function openOnAPage(b: Backend) {
		serveBackend(b);
		serveClientTemplates([
			summary({ id: ANAMNESE, name: "Anamnese" }),
			summary({ id: CLIENTE, name: "Cliente" }),
		]);
		renderClients(
			<main>
				<ClientsList />
			</main>,
		);
		await screen.findByText("Ana Souza");
	}

	/** A mouse press: focuses what it lands on, as a browser does. */
	function mousePress(target: HTMLElement) {
		fireEvent.pointerDown(target, { pointerType: "mouse", button: 0 });
		fireEvent.mouseDown(target, { button: 0 });
		target.focus();
		fireEvent.click(target, { detail: 1, button: 0 });
	}

	const menuButtonOf = (name: string) =>
		within(rowOf(name)).getByRole("button", { name: tc("actions.menu") });

	async function openFromMenu(name: string, action: string) {
		mousePress(menuButtonOf(name));
		const menu = await screen.findByRole("menu");
		mousePress(await within(menu).findByRole("menuitem", { name: action }));
		return screen.findByRole("dialog");
	}

	const dialogGone = () =>
		waitFor(() =>
			expect(screen.queryByRole("dialog", { hidden: true })).toBeNull(),
		);

	it("AC-0020-34 cancelling a dialog opened from the row menu focuses the menu button", async () => {
		await openOnAPage(studio());
		const dialog = await openFromMenu("Ana Souza", tc("actions.delete"));

		press(within(dialog).getByRole("button", { name: tCommon("cancel") }));

		await dialogGone();
		await waitFor(() =>
			expect(document.activeElement).toBe(menuButtonOf("Ana Souza")),
		);
	});

	it("AC-0020-17 after a delete, focus is on the page heading once the row has left", async () => {
		const b = studio();
		await openOnAPage(b);
		const dialog = await openFromMenu("Ana Souza", tc("actions.delete"));
		fireEvent.change(within(dialog).getByLabelText(tc("delete.confirmLabel")), {
			target: { value: "Ana Souza" },
		});

		press(within(dialog).getByRole("button", { name: tc("delete.action") }));

		await waitFor(() => expect(screen.queryByText("Ana Souza")).toBeNull());
		await dialogGone();
		await waitFor(() =>
			expect(document.activeElement).toBe(
				screen.getByRole("heading", { level: 1, name: "Clientes" }),
			),
		);
	});

	it("AC-0020-40 opened for another client, it acts on that client and the field is empty", async () => {
		const b = studio();
		const [anaId, brunoId] = [idOf(b, "Ana Souza"), idOf(b, "Bruno Lima")];
		await openOnAPage(b);
		const first = await openFromMenu("Ana Souza", tc("actions.delete"));
		fireEvent.change(within(first).getByLabelText(tc("delete.confirmLabel")), {
			target: { value: "An" },
		});
		press(within(first).getByRole("button", { name: tCommon("cancel") }));

		// opened again at once, while the first one may still be leaving
		const second = await openFromMenu("Bruno Lima", tc("actions.delete"));

		expect(
			within(second).getByText(tc("delete.confirm", { name: "Bruno Lima" })),
		).toBeTruthy();
		const typed = within(second).getByLabelText(
			tc("delete.confirmLabel"),
		) as HTMLInputElement;
		expect(typed.value).toBe("");
		fireEvent.change(typed, { target: { value: "Bruno Lima" } });
		press(within(second).getByRole("button", { name: tc("delete.action") }));
		await waitFor(() => expect(post(brunoId, "delete")).toHaveLength(1));
		expect(post(anaId, "delete")).toHaveLength(0);
	});
});
