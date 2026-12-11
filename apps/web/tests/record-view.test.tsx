// W-view: SPEC-0003 AC-0003-15, -16 (view part), -18, -25, -27, -29, -50, -52,
// -70, -84, -85, -92, -95, -96 and the option-removal support check, and
// SPEC-0017 AC-0017-01 to -04, -24, -29, -32 to -34 (the header and the fields of
// the details page; jsdom applies no CSS, so what depends on layout is a
// Storybook check). Run for `clients` and `services`. The version read goes through forms-harness; the
// record read goes through the fake RecordAdapter of record-harness.
import {
	cleanup,
	fireEvent,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RecordView } from "@/app/[lang]/(private)/orgs/[tenant]/_components/records/record-view";
import {
	callsTo,
	ENTITIES,
	ENTITY,
	type Entity,
	type FakeAdapter,
	FORM_ID,
	fakeAdapter,
	field,
	formatDuration,
	formatPrice,
	never,
	pageHeader,
	pageText,
	RECORD_ID,
	record,
	renderApp,
	resetApi,
	restoreScreen,
	serveVersion,
	setRoute,
	setScreen,
	stubFetch,
	systemFieldsOf,
	TENANT,
} from "./record-harness";

vi.mock("axios", async (importOriginal) => {
	const mod = await importOriginal<typeof import("axios")>();
	const harness = await import("./record-harness");
	harness.installAxiosAdapter(mod.default, mod.AxiosError);
	return mod;
});
vi.mock("@/i18n/navigation", async () =>
	(await import("./record-harness")).i18nNavigationMock(),
);
vi.mock("next/navigation", async () =>
	(await import("./record-harness")).nextNavigationMock(),
);

beforeEach(() => {
	resetApi();
	stubFetch();
	setRoute({});
});
afterEach(() => {
	cleanup();
	restoreScreen();
	vi.unstubAllGlobals();
});

// ------------------------------------------------------------------ helpers

const MASK = "••••••";

type Fields = ReturnType<typeof systemFieldsOf>;
type ViewProps = ComponentProps<typeof RecordView>;

function viewOf(h: FakeAdapter, extra: Partial<ViewProps> = {}) {
	return <RecordView adapter={h.adapter} recordId={RECORD_ID} {...extra} />;
}
let shownLabels: string[] = [];

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The leaf element that carries `label` (alone, or followed by ":" and the value). */
function labelEl(
	label: string,
	root: ParentNode = document.body,
): Element | null {
	const re = new RegExp(`^${escapeRe(label)}(:|$)`);
	return (
		Array.from(root.querySelectorAll("*")).find(
			(el) =>
				el.children.length === 0 && re.test((el.textContent ?? "").trim()),
		) ?? null
	);
}

/** The smallest container of `label` that holds no other field's label. */
function rowOf(label: string): HTMLElement {
	const start = labelEl(label);
	if (!start) throw new Error(`No label "${label}" on the page`);
	const others = shownLabels.filter((l) => l !== label);
	let node: HTMLElement = start as HTMLElement;
	while (node.parentElement) {
		const parent = node.parentElement;
		if (others.some((l) => labelEl(l, parent))) break;
		if (parent === document.body) break;
		node = parent;
	}
	return node;
}

async function openView(
	entity: Entity,
	h: FakeAdapter,
	rec: ReturnType<typeof record>,
	fields: Fields,
	extra: Partial<ViewProps> = {},
) {
	serveVersion(rec.form.version, fields);
	h.state.read = async () => ({ ok: true, record: rec });
	shownLabels = fields.map((f) => f.label);
	renderApp(viewOf(h, extra));
	// the name is in the header, not in a row (AC-0017-32): wait for the next field
	await screen.findByText(
		new RegExp(`^${escapeRe(ENTITY[entity].systemLabels[1])}(:|$)`),
	);
}

const loadingMarker = (copy: string) =>
	screen.findAllByLabelText(copy).catch(() => screen.findAllByText(copy));

const olderVersion = (rec: ReturnType<typeof record>) => ({
	...rec,
	form: { ...rec.form, version: 1, latestVersion: 2 },
});

// ------------------------------------------------------------------- tests

describe.each(ENTITIES)("W-view (%s)", (entity) => {
	const tr = ENTITY[entity].tr;
	let h: FakeAdapter;
	let sys: Fields;
	beforeEach(() => {
		h = fakeAdapter(entity);
		sys = systemFieldsOf(entity);
	});

	it("AC-0003-15 shows a relabelled field with its stored value under the new label", async () => {
		// the version read already carries the new label; the stored value is unchanged
		const ocupacao = field({ label: "Ocupação", type: "text" });
		const rec = record(entity, { values: { [ocupacao.id]: "Engenheira" } });

		await openView(entity, h, rec, [...sys, ocupacao]);

		expect(rowOf("Ocupação").textContent).toContain("Engenheira");
		expect(screen.queryByText(/Profissão/)).toBeNull();
	});

	it("AC-0003-16 (view part) shows a field removed from the latest version with its value, from the record's own version", async () => {
		const hobby = field({ label: "Hobby", type: "text" });
		const rec = olderVersion(
			record(entity, { values: { [hobby.id]: "Corrida" } }),
		);

		await openView(entity, h, rec, [...sys, hobby]);

		expect(rowOf("Hobby").textContent).toContain("Corrida");
		expect(callsTo("GET", `/api/forms/${FORM_ID}/versions/1`)).toHaveLength(1);
	});

	it("AC-0003-18 masks a protected value with Mostrar, shows it on press and masks it again after a remount", async () => {
		const diagnostico = field({
			label: "Diagnóstico",
			type: "text",
			sensitive: true,
		});
		const rec = record(entity, { values: { [diagnostico.id]: "Hipertensão" } });
		const fields = [...sys, diagnostico];
		await openView(entity, h, rec, fields);
		const row = rowOf("Diagnóstico");
		expect(row.textContent).toContain(MASK);
		expect(pageText()).not.toContain("Hipertensão");

		fireEvent.click(
			within(row).getByRole("button", {
				name: new RegExp(`^${tr("view.reveal")}`),
			}),
		);

		await waitFor(() =>
			expect(rowOf("Diagnóstico").textContent).toContain("Hipertensão"),
		);
		cleanup();
		await openView(entity, h, rec, fields);
		expect(rowOf("Diagnóstico").textContent).toContain(MASK);
		expect(pageText()).not.toContain("Hipertensão");
	});

	it("AC-0003-25 shows version 1's fields and the older-version notice when the latest version is 2", async () => {
		const hobby = field({ label: "Hobby", type: "text" });
		const rec = olderVersion(
			record(entity, { values: { [hobby.id]: "Corrida" } }),
		);

		await openView(entity, h, rec, [...sys, hobby]);

		expect(rowOf("Hobby")).toBeTruthy();
		expect(pageText()).toContain(tr("view.olderVersion"));
	});

	it("AC-0003-27 shows a protected cpf masked, then formatted after Mostrar", async () => {
		const cpf = field({ label: "CPF", type: "cpf", sensitive: true });
		const rec = record(entity, { values: { [cpf.id]: "52998224725" } });
		await openView(entity, h, rec, [...sys, cpf]);
		expect(rowOf("CPF").textContent).toContain(MASK);
		expect(pageText()).not.toContain("52998224725");

		fireEvent.click(
			within(rowOf("CPF")).getByRole("button", {
				name: new RegExp(`^${tr("view.reveal")}`),
			}),
		);

		await waitFor(() =>
			expect(rowOf("CPF").textContent).toContain("529.982.247-25"),
		);
	});

	it("AC-0003-29 marks a required field without a value as pending and no other field", async () => {
		const profissao = field({
			label: "Profissão",
			type: "text",
			required: true,
		});
		const objetivo = field({ label: "Objetivo", type: "long_text" });
		const rec = record(entity, { missingRequired: [profissao.id] });

		await openView(entity, h, rec, [...sys, profissao, objetivo]);

		expect(rowOf("Profissão").textContent).toContain(
			tr("view.missingRequired"),
		);
		expect(rowOf("Objetivo").textContent).not.toContain(
			tr("view.missingRequired"),
		);
	});

	it("AC-0003-50 says the record was not found for an unknown record id", async () => {
		// the default fake read answers with the entity's 404 key
		renderApp(viewOf(h));

		await screen.findByText(tr("view.notFound"));
		expect(h.log.reads).toEqual([RECORD_ID]);
	});

	it("AC-0003-52 shows the load error with a retry that reads the record again", async () => {
		h.state.read = async () => ({ ok: false, error: "unexpected" });
		renderApp(viewOf(h));
		await screen.findByText(tr("view.loadError"));
		expect(h.log.reads).toHaveLength(1);
		serveVersion(1, sys);
		h.state.read = async () => ({ ok: true, record: record(entity) });
		shownLabels = sys.map((f) => f.label);

		fireEvent.click(screen.getByRole("button", { name: tr("form.retry") }));

		await screen.findByText(
			new RegExp(`^${escapeRe(ENTITY[entity].systemLabels[1])}(:|$)`),
		);
		expect(h.log.reads).toHaveLength(2);
		expect(screen.queryByText(tr("view.loadError"))).toBeNull();
	});

	it("AC-0003-70 shows a yes_no field without a value as Não", async () => {
		const fumante = field({ label: "Fumante", type: "yes_no" });
		const rec = record(entity, { values: { [fumante.id]: false } });

		await openView(entity, h, rec, [...sys, fumante]);

		expect(rowOf("Fumante").textContent).toContain(tr("view.no"));
	});

	it("AC-0003-84 shows a select option under its current label", async () => {
		const turno = field({
			label: "Turno",
			type: "select",
			options: [
				{ id: "opt-manha", label: "Manhã" },
				{ id: "opt-tarde", label: "Vespertino" },
			],
		});
		const rec = olderVersion(
			record(entity, { values: { [turno.id]: "opt-tarde" } }),
		);

		await openView(entity, h, rec, [...sys, turno]);

		expect(rowOf("Turno").textContent).toContain("Vespertino");
		expect(pageText()).not.toContain("Tarde");
	});

	it("AC-0003-85 masks a field turned protected after the record was saved", async () => {
		const hobby = field({ label: "Hobby", type: "text", sensitive: true });
		const rec = olderVersion(
			record(entity, { values: { [hobby.id]: "Corrida" } }),
		);

		await openView(entity, h, rec, [...sys, hobby]);

		const row = rowOf("Hobby");
		expect(row.textContent).toContain(MASK);
		expect(row.textContent).not.toContain("Corrida");
		expect(
			within(row).getByRole("button", {
				name: new RegExp(`^${tr("view.reveal")}`),
			}),
		).toBeTruthy();
	});

	it("AC-0003-92 shows the skeleton named by the loading copy while the record is pending", async () => {
		h.state.read = () => never() as never;

		renderApp(viewOf(h));

		const marker = await loadingMarker(tr("view.loading"));
		expect(marker.length).toBeGreaterThan(0);
	});

	it("AC-0003-95 shows an em dash for an optional field without a value", async () => {
		const hobby = field({ label: "Hobby", type: "text" });
		const rec = record(entity, { values: {} });

		await openView(entity, h, rec, [...sys, hobby]);

		expect(rowOf("Hobby").textContent).toContain(tr("view.empty"));
		expect(tr("view.empty")).toBe("—");
	});

	it("AC-0003-96 masks a revealed protected value again on Ocultar", async () => {
		const diagnostico = field({
			label: "Diagnóstico",
			type: "text",
			sensitive: true,
		});
		const rec = record(entity, { values: { [diagnostico.id]: "Hipertensão" } });
		await openView(entity, h, rec, [...sys, diagnostico]);
		fireEvent.click(
			within(rowOf("Diagnóstico")).getByRole("button", {
				name: new RegExp(`^${tr("view.reveal")}`),
			}),
		);
		await waitFor(() =>
			expect(rowOf("Diagnóstico").textContent).toContain("Hipertensão"),
		);

		fireEvent.click(
			within(rowOf("Diagnóstico")).getByRole("button", {
				name: new RegExp(`^${tr("view.hide")}`),
			}),
		);

		await waitFor(() =>
			expect(rowOf("Diagnóstico").textContent).toContain(MASK),
		);
		expect(pageText()).not.toContain("Hipertensão");
	});

	it("support option removed with Manter existentes: the record stays on its version and view shows the removed option", async () => {
		// supports SPEC-0004's check of AC-0002-19; claims no verification
		const turno = field({
			label: "Turno",
			type: "select",
			options: [
				{ id: "opt-manha", label: "Manhã" },
				{ id: "opt-tarde", label: "Tarde" },
			],
		});
		const rec = olderVersion(
			record(entity, { values: { [turno.id]: "opt-tarde" } }),
		);

		await openView(entity, h, rec, [...sys, turno]);

		expect(rowOf("Turno").textContent).toContain("Tarde");
		expect(callsTo("GET", `/api/forms/${FORM_ID}/versions/1`)).toHaveLength(1);
	});
});

describe("W-view (services) system field formats", () => {
	it("AC-0017-24 keeps the duration and price formats of the system formatters, never raw", async () => {
		const h = fakeAdapter("services");
		const sys = systemFieldsOf("services");
		const rec = record("services", { durationMinutes: 90, priceCents: 15000 });

		await openView("services", h, rec, sys);

		expect(formatDuration(90)).toBe("1h 30min");
		expect(formatPrice(15000)).toBe("R$ 150,00");
		expect(rowOf("Duração (minutos)").textContent).toContain("1h 30min");
		expect(rowOf("Preço").textContent).toContain("R$ 150,00");
		expect(pageText()).not.toContain("15000");
		expect(rowOf("Duração (minutos)").textContent).not.toMatch(
			/(^|\D)90(\D|$)/,
		);
	});
});

describe.each(ENTITIES)("W-view header (%s)", (entity) => {
	const tr = ENTITY[entity].tr;
	let h: FakeAdapter;
	let sys: Fields;
	beforeEach(() => {
		h = fakeAdapter(entity);
		sys = systemFieldsOf(entity);
	});
	const name = () => String(record(entity).name);
	const labels = (selector: string) =>
		Array.from(document.querySelectorAll(selector)).map((el) =>
			(el.textContent ?? "").trim(),
		);
	const noNavigation = () => screen.queryAllByRole("navigation");

	it("AC-0017-01 the header shows the name as the only level-1 heading, and the template and version tags", async () => {
		await openView(entity, h, record(entity), sys);

		const headings = screen.getAllByRole("heading", { level: 1 });
		expect(headings).toHaveLength(1);
		expect(headings[0]?.textContent).toBe(name());
		const header = pageHeader();
		expect(header.contains(headings[0] as Element)).toBe(true);
		expect(within(header).getByRole("link", { name: "Ficha" })).toBeTruthy();
		expect(
			within(header).getByText(tr("view.versionTag", { version: 1 })),
		).toBeTruthy();
		expect(tr("view.versionTag", { version: 1 })).toBe("Versão 1");
	});

	it("AC-0017-02 the template tag links to the template's editor", async () => {
		await openView(entity, h, record(entity), sys);

		const tag = within(pageHeader()).getByRole("link", { name: "Ficha" });

		expect(tag.getAttribute("href")).toBe(`/orgs/${TENANT}/forms/${FORM_ID}`);
	});

	it("AC-0017-03 Voltar leads to the list and there is no breadcrumb, wide", async () => {
		setScreen("wide");
		await openView(entity, h, record(entity), sys);

		const back = within(pageHeader()).getByRole("link", {
			name: tr("form.back"),
		});

		expect(back.getAttribute("href")).toBe(h.adapter.listHref);
		expect(noNavigation()).toHaveLength(0);
		expect(screen.getAllByRole("link", { name: tr("form.back") })).toHaveLength(
			1,
		);
	});

	it("AC-0017-03 Voltar leads to the list and there is no breadcrumb, narrow", async () => {
		setScreen("narrow");
		await openView(entity, h, record(entity), sys);

		const back = within(pageHeader()).getByRole("link", {
			name: tr("form.back"),
		});

		expect(back.getAttribute("href")).toBe(h.adapter.listHref);
		expect(noNavigation()).toHaveLength(0);
		expect(screen.getAllByRole("link", { name: tr("form.back") })).toHaveLength(
			1,
		);
	});

	it("AC-0017-04 a record on version 1 shows 'Versão 1' and the older-version notice below the header", async () => {
		await openView(entity, h, olderVersion(record(entity)), sys);

		const header = pageHeader();
		expect(within(header).getByText("Versão 1")).toBeTruthy();
		const notice = screen.getByText(tr("view.olderVersion"));
		expect(header.contains(notice)).toBe(false);
		expect(
			header.compareDocumentPosition(notice) & Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy();
	});

	it("AC-0017-24 the fields keep the template's order, without the name", async () => {
		const regiao = field({
			label: "Região do corpo",
			type: "select",
			options: [{ id: "opt-costas", label: "Costas" }],
		});
		const cuidados = field({ label: "Cuidados", type: "long_text" });
		const avaliacao = field({ label: "Avaliação", type: "yes_no" });
		const fields = [...sys, regiao, cuidados, avaliacao];

		await openView(entity, h, record(entity), fields);

		expect(document.querySelectorAll("dl")).toHaveLength(1);
		expect(labels("dt")).toEqual([...fields.slice(1).map((f) => f.label)]);
		expect(document.querySelectorAll("dd")).toHaveLength(fields.length - 1);
	});

	it("AC-0017-29 'Preenchimento pendente' shows in its field's row, and only there", async () => {
		const profissao = field({
			label: "Profissão",
			type: "text",
			required: true,
		});
		const objetivo = field({ label: "Objetivo", type: "long_text" });
		const rec = record(entity, { missingRequired: [profissao.id] });

		await openView(entity, h, rec, [...sys, profissao, objetivo]);

		expect(rowOf("Profissão").textContent).toContain(
			tr("view.missingRequired"),
		);
		expect(screen.getAllByText(tr("view.missingRequired"))).toHaveLength(1);
	});

	it("AC-0017-32 the name is in the header and in no row", async () => {
		await openView(entity, h, record(entity), sys);

		expect(within(pageHeader()).getByText(name())).toBeTruthy();
		const dl = document.querySelector("dl") as HTMLElement;
		expect(dl.textContent).not.toContain(name());
		expect(labels("dt")).not.toContain(ENTITY[entity].systemLabels[0]);
	});

	it("AC-0017-33 while loading the header has only the way back, above skeleton rows", async () => {
		h.state.read = () => never() as never;

		renderApp(viewOf(h));

		const marker = await loadingMarker(tr("view.loading"));
		const header = pageHeader();
		const links = within(header).getAllByRole("link");
		expect(links.map((l) => l.getAttribute("href"))).toEqual([
			h.adapter.listHref,
		]);
		expect(within(header).getByRole("link", { name: tr("form.back") })).toBe(
			links[0],
		);
		expect(within(header).queryAllByRole("button")).toHaveLength(0);
		expect(within(header).queryAllByRole("heading")).toHaveLength(0);
		expect(header.contains(marker[0] as Element)).toBe(false);
		expect(
			header.compareDocumentPosition(marker[0] as Element) &
				Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy();
	});

	it("AC-0017-33 after a load error the header has only the way back, and Tentar novamente loads again", async () => {
		h.state.read = async () => ({ ok: false, error: "unexpected" });
		renderApp(viewOf(h));
		await screen.findByText(tr("view.loadError"));

		const header = pageHeader();
		expect(within(header).getAllByRole("link")).toHaveLength(1);
		expect(
			within(header).getByRole("link", { name: tr("form.back") }),
		).toBeTruthy();
		expect(within(header).queryAllByRole("button")).toHaveLength(0);
		expect(within(header).queryAllByRole("heading")).toHaveLength(0);
		serveVersion(1, sys);
		h.state.read = async () => ({ ok: true, record: record(entity) });
		shownLabels = sys.map((f) => f.label);

		fireEvent.click(screen.getByRole("button", { name: tr("form.retry") }));

		await screen.findByRole("heading", { level: 1, name: name() });
		expect(h.log.reads).toHaveLength(2);
	});

	it("AC-0017-34 a 404 shows 'Cadastro não encontrado.' with only the way back", async () => {
		// the default fake read answers with the entity's 404 key
		renderApp(viewOf(h));

		await screen.findByText(tr("view.notFound"));

		expect(tr("view.notFound")).toBe("Cadastro não encontrado.");
		const header = pageHeader();
		expect(within(header).getAllByRole("link")).toHaveLength(1);
		expect(
			within(header).getByRole("link", { name: tr("form.back") }),
		).toBeTruthy();
		expect(within(header).queryAllByRole("button")).toHaveLength(0);
		expect(within(header).queryAllByRole("heading")).toHaveLength(0);
		expect(screen.getAllByRole("link", { name: tr("form.back") })).toHaveLength(
			1,
		);
		expect(noNavigation()).toHaveLength(0);
	});
});

describe("W-view actions prop (SPEC-0004 G-1)", () => {
	it("SPEC-0004 G-1 renders `actions` with the loaded record and a reload that re-reads it", async () => {
		const h = fakeAdapter("clients");
		const sys = systemFieldsOf("clients");
		const rec = record("clients", { name: "Ana Souza" });
		serveVersion(rec.form.version, sys);
		h.state.read = async () => ({ ok: true, record: rec });

		renderApp(
			<RecordView
				adapter={h.adapter}
				recordId={RECORD_ID}
				actions={(loaded, reload) => (
					<div>
						<span>{`actions for ${String(loaded.name)}`}</span>
						<button type="button" onClick={reload}>
							reload-now
						</button>
					</div>
				)}
			/>,
		);

		await screen.findByText("actions for Ana Souza");
		expect(h.log.reads).toHaveLength(1);

		// the stored client changes elsewhere; reload shows the new read
		h.state.read = async () => ({
			ok: true,
			record: record("clients", { name: "Ana Lima" }),
		});
		fireEvent.click(screen.getByRole("button", { name: "reload-now" }));

		await screen.findByText("actions for Ana Lima");
		expect(h.log.reads).toHaveLength(2);
	});
});
