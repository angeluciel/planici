// W-form: SPEC-0003 AC-0003-01, -16 (new and edit parts), -21, -28, -47, -48, -49,
// -51, -53, -61, -77, -78, -80, -83, -90, -91, -93, -94, AC-0001-10 (partly), the
// save-error routing check and SPEC-0017 AC-0017-12 to -17, -19 to -22, -26 to -28,
// -31, -33 to -37 (the header and the rows of the new and edit pages; jsdom
// applies no CSS or Tab key, so outlines and the screen widths are Storybook checks).
// Run for `clients` and `services`.
// Network: template and version reads go through forms-harness; the record
// calls go through the fake RecordAdapter of record-harness.
import {
	act,
	cleanup,
	fireEvent,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RecordForm } from "@/app/[lang]/(private)/orgs/[tenant]/_components/records/record-form";
import {
	callsTo,
	describedText,
	ENTITIES,
	ENTITY,
	type Entity,
	entityTemplate,
	type FakeAdapter,
	FORM_ID,
	fakeAdapter,
	field,
	labelRe,
	navigatedTo,
	never,
	on,
	pageHeader,
	RECORD_ID,
	record,
	renderApp,
	resetApi,
	serveTemplateOf,
	serveVersion,
	setRoute,
	stubFetch,
	systemFieldsOf,
	VALID_SYSTEM,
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
	vi.spyOn(window, "confirm").mockReturnValue(false);
});
afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
});

// ------------------------------------------------------------------ helpers

const input = (label: string) =>
	screen.getByLabelText(labelRe(label)) as HTMLInputElement;
const typeInto = (label: string, value: string) =>
	fireEvent.change(input(label), { target: { value } });
const saveButton = (entity: Entity) =>
	screen.getByRole("button", { name: ENTITY[entity].tr("form.save") });
const press = (target: Element) => {
	fireEvent.pointerDown(target);
	fireEvent.click(target);
};

function fillSystem(entity: Entity) {
	for (const [label, typed] of VALID_SYSTEM[entity]) typeInto(label, typed);
}

/** Opens the fill-in form of a new record and waits for the first system field. */
async function openNew(entity: Entity, h: FakeAdapter) {
	render(entity, h, { mode: "create", formId: FORM_ID });
	await screen.findByLabelText(labelRe(ENTITY[entity].systemLabels[0]));
}

function render(
	_entity: Entity,
	h: FakeAdapter,
	props:
		| { mode: "create"; formId: string }
		| { mode: "edit"; recordId: string },
) {
	return renderApp(<RecordForm adapter={h.adapter} {...props} />);
}

/** Opens the edit form of `rec`, whose version read serves `fields`. */
async function openEdit(
	entity: Entity,
	h: FakeAdapter,
	rec: ReturnType<typeof record>,
	fields: ReturnType<typeof systemFieldsOf>,
) {
	serveVersion(rec.form.version, fields);
	h.state.read = async () => ({ ok: true, record: rec });
	render(entity, h, { mode: "edit", recordId: RECORD_ID });
	await screen.findByLabelText(labelRe(ENTITY[entity].systemLabels[0]));
}

const loadingMarker = (copy: string) => screen.findAllByText(copy);

// ------------------------------------------------------------------- tests

describe.each(ENTITIES)("W-form (%s)", (entity) => {
	const tr = ENTITY[entity].tr;
	const sysLabels = ENTITY[entity].systemLabels;
	let h: FakeAdapter;
	beforeEach(() => {
		h = fakeAdapter(entity);
	});

	it("AC-0003-01 shows the inputs in version order with * on required ones only", async () => {
		const profissao = field({ label: "Profissão", type: "text" });
		const objetivo = field({ label: "Objetivo", type: "long_text" });
		serveTemplateOf(entityTemplate(entity, [profissao, objetivo]));

		await openNew(entity, h);

		const labels = [...sysLabels, "Profissão", "Objetivo"];
		const required = [...ENTITY[entity].systemRequired, false, false];
		const els = labels.map((l) => input(l));
		for (let i = 1; i < els.length; i++) {
			const before = els[i - 1] as HTMLElement;
			const after = els[i] as HTMLElement;
			expect(
				before.compareDocumentPosition(after) &
					Node.DOCUMENT_POSITION_FOLLOWING,
			).toBeTruthy();
		}
		els.forEach((el, i) => {
			if (i === 0) {
				// SPEC-0007: the name is the heading input, named by aria-label,
				// announced as required and with no "*"
				expect(el.getAttribute("aria-required")).toBe("true");
				expect(el.getAttribute("aria-label")).toBe(labels[0]);
				expect(el.labels?.length ?? 0).toBe(0);
				return;
			}
			const marked = (el.labels?.[0]?.textContent ?? "").includes("*");
			expect(marked).toBe(required[i]);
		});
	});

	it("AC-0001-10 (partly) shows the template name as a tag in the header of the fill-in form opened with the template id", async () => {
		serveTemplateOf(entityTemplate(entity, [], { name: "Ficha nutricional" }));

		await openNew(entity, h);

		expect(within(pageHeader()).getByText("Ficha nutricional")).toBeTruthy();
		expect(callsTo("GET", `/api/forms/${FORM_ID}`)).toHaveLength(1);
	});

	it("AC-0003-16 (new record) does not offer a removed field on the latest version", async () => {
		const profissao = field({ label: "Profissão", type: "text" });
		serveTemplateOf(entityTemplate(entity, [profissao], { version: 2 }));

		await openNew(entity, h);

		expect(input("Profissão")).toBeTruthy();
		expect(screen.queryByLabelText(labelRe("Hobby"))).toBeNull();
	});

	it("AC-0003-16 (edit part) shows the removed field with its value from the record's own version", async () => {
		const sys = systemFieldsOf(entity);
		const hobby = field({ label: "Hobby", type: "text" });
		const rec = record(entity, {
			form: {
				id: FORM_ID,
				name: "Ficha",
				version: 1,
				latestVersion: 2,
				status: "active",
			},
			values: { [hobby.id]: "Corrida" },
		});

		await openEdit(entity, h, rec, [...sys, hobby]);

		expect(input("Hobby").value).toBe("Corrida");
		expect(callsTo("GET", `/api/forms/${FORM_ID}/versions/1`)).toHaveLength(1);
		expect(callsTo("GET", `/api/forms/${FORM_ID}`)).toHaveLength(0);
	});

	it("AC-0003-21 shows every invalid field inline with the error summary, focuses the first and sends nothing", async () => {
		const profissao = field({
			label: "Profissão",
			type: "text",
			required: true,
		});
		const objetivo = field({ label: "Objetivo", type: "long_text" });
		serveTemplateOf(entityTemplate(entity, [profissao, objetivo]));
		await openNew(entity, h);
		// clients: name blank, e-mail malformed, required Profissão blank.
		// services: name, duration and price blank (all three are required).
		if (entity === "clients") typeInto("E-mail", "ana@");
		// services keep exactly three invalid fields (the AC's Given)
		else typeInto("Profissão", "Engenheira");
		const invalid =
			entity === "clients"
				? [sysLabels[0], sysLabels[1], "Profissão"]
				: [sysLabels[0], sysLabels[1], sysLabels[2]];

		fireEvent.click(saveButton(entity));

		await screen.findByText(tr("form.errorSummary", { count: 3 }));
		for (const label of invalid) {
			expect(input(label).getAttribute("aria-invalid")).toBe("true");
			expect(describedText(input(label))).not.toBe("");
		}
		expect(input("Objetivo").getAttribute("aria-invalid")).toBeNull();
		expect(document.activeElement).toBe(input(invalid[0] as string));
		expect(h.log.creates).toHaveLength(0);
	});

	it("AC-0003-28 reloads version 3 after record.form-changed, keeps the typed value of a surviving field and drops the removed one", async () => {
		const sys = systemFieldsOf(entity);
		const profissao = field({ label: "Profissão", type: "text" });
		const hobby = field({ label: "Hobby", type: "text" });
		const v2 = entityTemplate(entity, [profissao, hobby], { version: 2 }, sys);
		const v3 = entityTemplate(entity, [profissao], { version: 3 }, sys);
		let latest = v2;
		on("GET", `/api/forms/${FORM_ID}`, () => ({ status: 200, body: latest }));
		h.state.create = async () => {
			latest = v3;
			return {
				ok: false,
				error: "record.form-changed",
				field: "formVersion",
			};
		};
		await openNew(entity, h);
		fillSystem(entity);
		typeInto("Profissão", "Engenheira");
		typeInto("Hobby", "Corrida");

		fireEvent.click(saveButton(entity));

		await screen.findByText(tr("form.formChanged"));
		await waitFor(() =>
			expect(screen.queryByLabelText(labelRe("Hobby"))).toBeNull(),
		);
		expect(input("Profissão").value).toBe("Engenheira");
		expect(input(sysLabels[0] as string).value).toBe(
			VALID_SYSTEM[entity][0]?.[1],
		);
		// saving again sends version 3 and no value for the removed field
		h.state.create = async (body) => ({
			ok: true,
			record: record(entity, {
				values: body.values as Record<string, unknown>,
			}),
		});
		fireEvent.click(saveButton(entity));
		await waitFor(() => expect(h.log.creates).toHaveLength(2));
		const second = h.log.creates[1] as {
			formVersion: number;
			values: Record<string, unknown>;
		};
		expect(second.formVersion).toBe(3);
		expect(second.values[profissao.id]).toBe("Engenheira");
		expect(hobby.id in second.values).toBe(false);
	});

	it("AC-0003-80 clears a select choice whose option is gone in the reloaded version", async () => {
		const sys = systemFieldsOf(entity);
		const manha = { id: "opt-manha", label: "Manhã" };
		const tarde = { id: "opt-tarde", label: "Tarde" };
		const turno = field({
			label: "Turno",
			type: "select",
			required: true,
			options: [manha, tarde],
		});
		const turnoV3 = { ...turno, options: [manha] };
		const v2 = entityTemplate(entity, [turno], { version: 2 }, sys);
		const v3 = entityTemplate(entity, [turnoV3], { version: 3 }, sys);
		let latest = v2;
		on("GET", `/api/forms/${FORM_ID}`, () => ({ status: 200, body: latest }));
		h.state.create = async () => {
			latest = v3;
			return {
				ok: false,
				error: "record.form-changed",
				field: "formVersion",
			};
		};
		await openNew(entity, h);
		fillSystem(entity);
		fireEvent.click(screen.getByRole("combobox", { name: labelRe("Turno") }));
		press(await screen.findByRole("option", { name: "Tarde" }));
		expect(
			screen.getByRole("combobox", { name: labelRe("Turno") }).textContent,
		).toContain("Tarde");

		fireEvent.click(saveButton(entity));

		await screen.findByText(tr("form.formChanged"));
		await waitFor(() => {
			const turnoBox = screen.getByRole("combobox", { name: labelRe("Turno") });
			expect(turnoBox.textContent).not.toContain("Tarde");
			expect(turnoBox.textContent).not.toContain("Manhã");
		});
	});

	it("AC-0003-47 says the template is unavailable, with a link back to the list, when it is archived", async () => {
		serveTemplateOf(
			entityTemplate(entity, [], { name: "Antigo", status: "archived" }),
		);

		render(entity, h, { mode: "create", formId: FORM_ID });

		await screen.findByText(tr("form.unavailable"));
		const back = within(pageHeader()).getByRole("link", {
			name: tr("form.back"),
		});
		expect(back.getAttribute("href")).toBe(h.adapter.listHref);
		expect(screen.getAllByRole("link", { name: tr("form.back") })).toHaveLength(
			1,
		);
		expect(screen.queryByLabelText(labelRe(sysLabels[0] as string))).toBeNull();
	});

	it("AC-0003-48 keeps every typed value and shows the save error when the save fails with a 500", async () => {
		const profissao = field({ label: "Profissão", type: "text" });
		serveTemplateOf(entityTemplate(entity, [profissao]));
		h.state.create = async () => ({ ok: false, error: "unexpected" });
		await openNew(entity, h);
		fillSystem(entity);
		typeInto("Profissão", "Engenheira");

		fireEvent.click(saveButton(entity));

		await screen.findByText(tr("form.saveError"));
		for (const [label, typed] of VALID_SYSTEM[entity])
			expect(input(label).value).toBe(typed);
		expect(input("Profissão").value).toBe("Engenheira");
	});

	it("AC-0003-49 asks to discard before leaving when Cancelar is pressed after typing", async () => {
		serveTemplateOf(entityTemplate(entity, []));
		await openNew(entity, h);
		typeInto(sysLabels[0] as string, "Ana");

		fireEvent.click(screen.getByRole("button", { name: tr("form.cancel") }));

		const dialog = await screen.findByRole("dialog");
		expect(within(dialog).getByText(tr("form.discard"))).toBeTruthy();
		expect(navigatedTo()).toHaveLength(0);
		expect(window.confirm).not.toHaveBeenCalled();

		fireEvent.click(
			within(dialog).getByRole("button", { name: tr("form.discardConfirm") }),
		);
		await waitFor(() =>
			expect(navigatedTo().join(" ")).toContain(h.adapter.listHref),
		);
	});

	it("AC-0003-49 (nothing typed) goes straight to the list on Cancelar", async () => {
		serveTemplateOf(entityTemplate(entity, []));
		await openNew(entity, h);

		fireEvent.click(screen.getByRole("button", { name: tr("form.cancel") }));

		await waitFor(() =>
			expect(navigatedTo().join(" ")).toContain(h.adapter.listHref),
		);
		expect(screen.queryByRole("dialog")).toBeNull();
	});

	it("AC-0003-49 an in-app link click while dirty shows the same confirmation (G-7)", async () => {
		serveTemplateOf(entityTemplate(entity, []));
		await openNew(entity, h);
		typeInto(sysLabels[0] as string, "Ana");
		const other = document.createElement("a");
		other.href = `/pt-BR/orgs/studio-ana-4f9k2m7x1q/${entity}`;
		other.textContent = "outra página";
		document.body.appendChild(other);

		const notPrevented = fireEvent.click(other);

		const dialog = await screen.findByRole("dialog");
		expect(within(dialog).getByText(tr("form.discard"))).toBeTruthy();
		expect(notPrevented).toBe(false);
		expect(navigatedTo()).toHaveLength(0);
		other.remove();
	});

	it("AC-0003-51 shows the load error with a retry that loads the template again", async () => {
		on("GET", `/api/forms/${FORM_ID}`, {
			status: 500,
			body: { error: "unexpected" },
		});

		render(entity, h, { mode: "create", formId: FORM_ID });

		await screen.findByText(tr("form.loadError"));
		expect(callsTo("GET", `/api/forms/${FORM_ID}`)).toHaveLength(1);
		serveTemplateOf(entityTemplate(entity, []));

		fireEvent.click(screen.getByRole("button", { name: tr("form.retry") }));

		await screen.findByLabelText(labelRe(sysLabels[0] as string));
		expect(callsTo("GET", `/api/forms/${FORM_ID}`)).toHaveLength(2);
		expect(screen.queryByText(tr("form.loadError"))).toBeNull();
	});

	it("AC-0003-53 says the record was not found when editing an unknown record id", async () => {
		render(entity, h, { mode: "edit", recordId: RECORD_ID });

		await screen.findByText(tr("form.notFound"));
		expect(h.log.reads).toEqual([RECORD_ID]);
		expect(
			within(pageHeader())
				.getByRole("link", { name: tr("form.back") })
				.getAttribute("href"),
		).toBe(h.adapter.listHref);
		expect(screen.getAllByRole("link", { name: tr("form.back") })).toHaveLength(
			1,
		);
		expect(screen.queryByLabelText(labelRe(sysLabels[0] as string))).toBeNull();
	});

	it("AC-0003-61 shows the revision-conflict banner with Recarregar and keeps the typed values until reloaded", async () => {
		const sys = systemFieldsOf(entity);
		const profissao = field({ label: "Profissão", type: "text" });
		const rec = record(entity, { values: { [profissao.id]: "Engenheira" } });
		await openEdit(entity, h, rec, [...sys, profissao]);
		h.state.update = async () => ({
			ok: false,
			error: "record.revision-conflict",
			field: "revision",
		});
		typeInto("Profissão", "Arquiteta");

		fireEvent.click(saveButton(entity));

		await screen.findByText(tr("form.revisionConflict"));
		expect(input("Profissão").value).toBe("Arquiteta");
		const reload = screen.getByRole("button", { name: tr("form.reload") });
		const readsBefore = h.log.reads.length;
		h.state.read = async () => ({
			ok: true,
			record: { ...rec, revision: 4, values: { [profissao.id]: "Designer" } },
		});

		fireEvent.click(reload);

		await waitFor(() => expect(input("Profissão").value).toBe("Designer"));
		expect(h.log.reads.length).toBe(readsBefore + 1);
	});

	it("AC-0003-77 says the template is unavailable when the save finds it archived (409 form.archived)", async () => {
		serveTemplateOf(entityTemplate(entity, []));
		h.state.create = async () => ({
			ok: false,
			error: "form.archived",
			field: "formId",
		});
		await openNew(entity, h);
		fillSystem(entity);

		fireEvent.click(saveButton(entity));

		await screen.findByText(tr("form.unavailable"));
		expect(
			screen.getByRole("link", { name: tr("form.back") }).getAttribute("href"),
		).toBe(h.adapter.listHref);
	});

	it("AC-0003-78 says the template is unavailable when the save finds it deleted (400 formId.invalid)", async () => {
		serveTemplateOf(entityTemplate(entity, []));
		h.state.create = async () => ({
			ok: false,
			error: "formId.invalid",
			field: "formId",
		});
		await openNew(entity, h);
		fillSystem(entity);

		fireEvent.click(saveButton(entity));

		await screen.findByText(tr("form.unavailable"));
		expect(
			screen.getByRole("link", { name: tr("form.back") }).getAttribute("href"),
		).toBe(h.adapter.listHref);
	});

	it("AC-0003-83 shows a protected value in plain text on the edit page", async () => {
		const sys = systemFieldsOf(entity);
		const diagnostico = field({
			label: "Diagnóstico",
			type: "text",
			sensitive: true,
		});
		const rec = record(entity, { values: { [diagnostico.id]: "Hipertensão" } });

		await openEdit(entity, h, rec, [...sys, diagnostico]);

		const el = input("Diagnóstico");
		expect(el.value).toBe("Hipertensão");
		expect(el.type).not.toBe("password");
	});

	it("AC-0003-90 shows the skeleton named by the loading copy while the template is pending", async () => {
		on("GET", `/api/forms/${FORM_ID}`, never);

		render(entity, h, { mode: "create", formId: FORM_ID });

		const marker = await loadingMarker(tr("form.loading"));
		expect(marker.length).toBeGreaterThan(0);
		expect(screen.queryByLabelText(labelRe(sysLabels[0] as string))).toBeNull();
	});

	it("AC-0003-91 disables Salvar and shows the saving copy with a spinner while the create is pending", async () => {
		serveTemplateOf(entityTemplate(entity, []));
		h.state.create = () => never() as never;
		await openNew(entity, h);
		fillSystem(entity);

		fireEvent.click(saveButton(entity));

		const busy = await screen.findByRole("button", { name: tr("form.saving") });
		const disabled =
			(busy as HTMLButtonElement).disabled ||
			busy.getAttribute("aria-disabled") === "true";
		expect(disabled).toBe(true);
		expect(busy.querySelector("svg")).not.toBeNull();
		expect(h.log.creates).toHaveLength(1);
	});

	it("AC-0003-93 shows the created toast and opens the new record's view page", async () => {
		serveTemplateOf(entityTemplate(entity, []));
		await openNew(entity, h);
		fillSystem(entity);

		fireEvent.click(saveButton(entity));

		await screen.findByText(tr("toast.created"));
		await waitFor(() =>
			expect(navigatedTo().join(" ")).toContain(h.adapter.viewHref(RECORD_ID)),
		);
		expect(h.log.creates).toHaveLength(1);
		expect(h.log.creates[0]).toMatchObject({ formId: FORM_ID, formVersion: 1 });
	});

	it("AC-0003-94 shows the saved toast and opens the record's view page after an edit", async () => {
		const sys = systemFieldsOf(entity);
		const profissao = field({ label: "Profissão", type: "text" });
		const rec = record(entity, { values: { [profissao.id]: "Engenheira" } });
		await openEdit(entity, h, rec, [...sys, profissao]);
		typeInto("Profissão", "Arquiteta");

		fireEvent.click(saveButton(entity));

		await screen.findByText(tr("toast.saved"));
		await waitFor(() =>
			expect(navigatedTo().join(" ")).toContain(h.adapter.viewHref(RECORD_ID)),
		);
		expect(h.log.updates).toHaveLength(1);
		expect(h.log.updates[0]?.id).toBe(RECORD_ID);
		expect(h.log.updates[0]?.body).toMatchObject({
			revision: 3,
			formVersion: 1,
		});
	});

	// ------------------------------------------------- save-error routing

	describe("routing of a rejected save", () => {
		it("routing a 409 whose field names a system attribute shows under that input", async () => {
			serveTemplateOf(entityTemplate(entity, []));
			const attribute = entity === "clients" ? "email" : "name";
			const target = entity === "clients" ? sysLabels[1] : sysLabels[0];
			h.state.create = async () => ({
				ok: false,
				error: entity === "clients" ? "clientEmail.taken" : "serviceName.taken",
				field: attribute,
			});
			await openNew(entity, h);
			fillSystem(entity);

			fireEvent.click(saveButton(entity));

			await waitFor(() =>
				expect(describedText(input(target as string))).not.toBe(""),
			);
			expect(input(target as string).getAttribute("aria-invalid")).toBe("true");
			// SPEC-0003 section 4.1 step 4: focus goes to the named input
			await waitFor(() =>
				expect(document.activeElement).toBe(input(target as string)),
			);
			expect(screen.queryByText(tr("form.saveError"))).toBeNull();
			expect(input(target as string).value).toBe(
				VALID_SYSTEM[entity].find(([l]) => l === target)?.[1],
			);
		});

		it("routing a rejection whose field names a custom value shows under that input", async () => {
			const profissao = field({ label: "Profissão", type: "text" });
			serveTemplateOf(entityTemplate(entity, [profissao]));
			h.state.create = async () => ({
				ok: false,
				error: "value.max",
				field: `values.${profissao.id}`,
			});
			await openNew(entity, h);
			fillSystem(entity);
			typeInto("Profissão", "x");

			fireEvent.click(saveButton(entity));

			await waitFor(() =>
				expect(describedText(input("Profissão"))).not.toBe(""),
			);
			await waitFor(() =>
				expect(document.activeElement).toBe(input("Profissão")),
			);
			expect(screen.queryByText(tr("form.saveError"))).toBeNull();
		});

		it("routing an onSaveError that returns true stops the default routing", async () => {
			serveTemplateOf(entityTemplate(entity, []));
			const failure = { ok: false as const, error: "consentText.outdated" };
			h.state.create = async () => failure;
			h.state.onSaveError = () => true;
			await openNew(entity, h);
			fillSystem(entity);

			fireEvent.click(saveButton(entity));

			await waitFor(() => expect(h.log.saveErrors).toEqual([failure]));
			expect(screen.queryByText(tr("form.saveError"))).toBeNull();
			for (const [label] of VALID_SYSTEM[entity])
				expect(input(label).getAttribute("aria-invalid")).toBeNull();
		});

		it("routing an onSaveError that returns false falls through to the save error", async () => {
			serveTemplateOf(entityTemplate(entity, []));
			h.state.create = async () => ({
				ok: false,
				error: "consentText.outdated",
			});
			h.state.onSaveError = () => false;
			await openNew(entity, h);
			fillSystem(entity);

			fireEvent.click(saveButton(entity));

			await screen.findByText(tr("form.saveError"));
			for (const [label, typed] of VALID_SYSTEM[entity])
				expect(input(label).value).toBe(typed);
		});

		it("routing a 422 at revision shows the save error", async () => {
			serveTemplateOf(entityTemplate(entity, []));
			h.state.create = async () => ({
				ok: false,
				error: "recordRevision.invalid",
				field: "revision",
			});
			await openNew(entity, h);
			fillSystem(entity);

			fireEvent.click(saveButton(entity));

			await screen.findByText(tr("form.saveError"));
			for (const [label, typed] of VALID_SYSTEM[entity])
				expect(input(label).value).toBe(typed);
		});

		it("routing a network failure shows the save error and keeps the typed values", async () => {
			serveTemplateOf(entityTemplate(entity, []));
			h.state.create = async () => ({
				ok: false,
				error: "network.unavailable",
			});
			await openNew(entity, h);
			fillSystem(entity);

			fireEvent.click(saveButton(entity));

			await screen.findByText(tr("form.saveError"));
			for (const [label, typed] of VALID_SYSTEM[entity])
				expect(input(label).value).toBe(typed);
		});

		it("routing an adapter that rejects shows the save error, keeps the typed values and enables Salvar again", async () => {
			serveTemplateOf(entityTemplate(entity, []));
			h.state.create = async () => {
				throw new Error("boom");
			};
			await openNew(entity, h);
			fillSystem(entity);

			fireEvent.click(saveButton(entity));

			await screen.findByText(tr("form.saveError"));
			for (const [label, typed] of VALID_SYSTEM[entity])
				expect(input(label).value).toBe(typed);
			const save = saveButton(entity) as HTMLButtonElement;
			expect(save.disabled).toBe(false);
		});
	});
});

// ---------------------------------------------- the page header (SPEC-0017)

describe.each(ENTITIES)("W-form header and rows (%s)", (entity) => {
	const tr = ENTITY[entity].tr;
	const sysLabels = ENTITY[entity].systemLabels;
	const nameLabel = sysLabels[0] as string;
	const storedName = String(record(entity).name);
	const unsaved = tr("form.unsaved");
	let h: FakeAdapter;
	beforeEach(() => {
		h = fakeAdapter(entity);
	});

	const back = () =>
		within(pageHeader()).getByRole("link", { name: tr("form.back") });
	/** What the header offers besides the way back must be absent: no name, tag or action. */
	function expectOnlyTheWayBack() {
		const header = pageHeader();
		expect(within(header).getAllByRole("link")).toEqual([back()]);
		expect(within(header).queryAllByRole("button")).toHaveLength(0);
		expect(within(header).queryAllByRole("textbox")).toHaveLength(0);
		expect(within(header).queryAllByRole("heading")).toHaveLength(0);
	}
	const after = (a: Element, b: Element) =>
		Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
	const editRecord = (over: Partial<ReturnType<typeof record>> = {}) =>
		record(entity, over);

	it("AC-0017-12 the header has the heading input, the template tag, Cancelar and the page's only Salvar, and no 'Modelo:'", async () => {
		serveTemplateOf(entityTemplate(entity, [], { name: "Ficha" }));

		await openNew(entity, h);

		const header = pageHeader();
		expect(
			within(header).getByRole("textbox", { name: nameLabel }),
		).toBeTruthy();
		expect(within(header).getByText("Ficha")).toBeTruthy();
		expect(
			within(header).getByRole("button", { name: tr("form.cancel") }),
		).toBeTruthy();
		const saves = screen.getAllByRole("button", { name: tr("form.save") });
		expect(saves).toHaveLength(1);
		expect(header.contains(saves[0] as Element)).toBe(true);
		expect(screen.queryByText(/Modelo:/)).toBeNull();
	});

	it("AC-0017-13 a page where nothing was typed does not say it has unsaved changes", async () => {
		serveTemplateOf(entityTemplate(entity, []));

		await openNew(entity, h);

		expect(screen.queryByText(unsaved)).toBeNull();
	});

	it("AC-0017-14 typing a name announces unsaved changes and keeps focus", async () => {
		serveTemplateOf(entityTemplate(entity, []));
		await openNew(entity, h);
		const el = input(nameLabel);
		el.focus();

		typeInto(nameLabel, "Drenagem");

		const status = within(pageHeader()).getByRole("status");
		expect(status.textContent).toBe(unsaved);
		expect(document.activeElement).toBe(el);
	});

	it("AC-0017-15 typing the name back removes the unsaved text", async () => {
		await openEdit(entity, h, editRecord(), systemFieldsOf(entity));
		expect(screen.queryByText(unsaved)).toBeNull();

		typeInto(nameLabel, `${storedName} 2`);
		expect(screen.getByText(unsaved)).toBeTruthy();
		typeInto(nameLabel, storedName);

		expect(screen.queryByText(unsaved)).toBeNull();
	});

	it("AC-0017-15 typing a custom value back removes the unsaved text", async () => {
		const profissao = field({ label: "Profissão", type: "text" });
		const rec = editRecord({ values: { [profissao.id]: "Engenheira" } });
		await openEdit(entity, h, rec, [...systemFieldsOf(entity), profissao]);

		typeInto("Profissão", "Arquiteta");
		expect(screen.getByText(unsaved)).toBeTruthy();
		typeInto("Profissão", "Engenheira");

		expect(screen.queryByText(unsaved)).toBeNull();
	});

	it("AC-0017-16 a failed save shows the banner below the header and keeps the unsaved text", async () => {
		await openEdit(entity, h, editRecord(), systemFieldsOf(entity));
		h.state.update = async () => ({ ok: false, error: "unexpected" });
		typeInto(nameLabel, `${storedName} 2`);

		fireEvent.click(saveButton(entity));

		const banner = await screen.findByText(
			tr("form.saveError"),
			{},
			{ timeout: 3000 },
		);
		const header = pageHeader();
		expect(header.contains(banner)).toBe(false);
		expect(after(header, banner)).toBe(true);
		expect(within(header).getByText(unsaved)).toBeTruthy();
	});

	it("AC-0017-17 the edit page has the name, the template and version tags, Cancelar and Salvar", async () => {
		await openEdit(entity, h, editRecord(), systemFieldsOf(entity));

		const header = pageHeader();
		expect((input(nameLabel) as HTMLInputElement).value).toBe(storedName);
		expect(header.contains(input(nameLabel))).toBe(true);
		expect(within(header).getByText("Ficha")).toBeTruthy();
		expect(
			within(header).getByText(tr("view.versionTag", { version: 1 })),
		).toBeTruthy();
		expect(
			within(header).getByRole("button", { name: tr("form.cancel") }),
		).toBeTruthy();
		expect(
			within(header).getByRole("button", { name: tr("form.save") }),
		).toBeTruthy();
		expect(within(header).queryByText(tr("list.inactiveBadge"))).toBeNull();
	});

	it("AC-0017-17 the edit page of an inactive record also has its 'Arquivado' or 'Inativo' tag (R2)", async () => {
		await openEdit(
			entity,
			h,
			editRecord({ status: "inactive" }),
			systemFieldsOf(entity),
		);

		expect(
			within(pageHeader()).getByText(tr("list.inactiveBadge")),
		).toBeTruthy();
	});

	it("AC-0017-19 the way back asks before discarding changes", async () => {
		serveTemplateOf(entityTemplate(entity, []));
		await openNew(entity, h);
		typeInto(nameLabel, "Drenagem");

		fireEvent.click(back());

		const dialog = await screen.findByRole("dialog");
		expect(within(dialog).getByText(tr("form.discard"))).toBeTruthy();
		expect(navigatedTo()).toHaveLength(0);
	});

	it("AC-0017-20 the way back with nothing typed goes to the list, with no question", async () => {
		serveTemplateOf(entityTemplate(entity, []));
		await openNew(entity, h);
		// the guard prevents the click while something changed; record that, then
		// stop jsdom from following the link
		let prevented: boolean | null = null;
		const watch = (event: Event) => {
			prevented = event.defaultPrevented;
			event.preventDefault();
		};
		document.addEventListener("click", watch);

		fireEvent.click(back());
		document.removeEventListener("click", watch);

		expect(back().getAttribute("href")).toBe(h.adapter.listHref);
		expect(prevented).toBe(false);
		expect(screen.queryByRole("dialog")).toBeNull();
	});

	it("AC-0017-21 Cancelar on an unchanged edit page goes to the details page", async () => {
		await openEdit(entity, h, editRecord(), systemFieldsOf(entity));

		fireEvent.click(
			within(pageHeader()).getByRole("button", { name: tr("form.cancel") }),
		);

		await waitFor(() =>
			expect(navigatedTo()).toContain(h.adapter.viewHref(RECORD_ID)),
		);
		expect(navigatedTo().join(" ")).not.toContain(`${h.adapter.listHref}"`);
		expect(screen.queryByRole("dialog")).toBeNull();
	});

	it("AC-0017-21 the way back of an unchanged edit page goes to the details page (R5)", async () => {
		await openEdit(entity, h, editRecord(), systemFieldsOf(entity));

		expect(back().getAttribute("href")).toBe(h.adapter.viewHref(RECORD_ID));
	});

	it("AC-0017-22 while saving the header's actions are disabled and Salvar says so", async () => {
		serveTemplateOf(entityTemplate(entity, []));
		h.state.create = () => never() as never;
		await openNew(entity, h);
		fillSystem(entity);

		fireEvent.click(saveButton(entity));

		const header = pageHeader();
		const busy = await within(header).findByRole("button", {
			name: tr("form.saving"),
		});
		expect((busy as HTMLButtonElement).disabled).toBe(true);
		const cancel = within(header).getByRole("button", {
			name: tr("form.cancel"),
		});
		expect((cancel as HTMLButtonElement).disabled).toBe(true);
	});

	it("AC-0017-26 each input has its field's label as name, and icons are hidden", async () => {
		const profissao = field({ label: "Profissão", type: "text" });
		const cuidados = field({ label: "Cuidados", type: "long_text" });
		const regiao = field({
			label: "Região do corpo",
			type: "select",
			options: [{ id: "opt-costas", label: "Costas" }],
		});
		const avaliacao = field({ label: "Avaliação", type: "yes_no" });
		serveTemplateOf(
			entityTemplate(entity, [profissao, cuidados, regiao, avaliacao]),
		);

		await openNew(entity, h);

		expect(
			screen.getByRole("textbox", { name: labelRe("Profissão") }),
		).toBeTruthy();
		expect(
			screen.getByRole("textbox", { name: labelRe("Cuidados") }),
		).toBeTruthy();
		expect(
			screen.getByRole("combobox", { name: labelRe("Região do corpo") }),
		).toBeTruthy();
		expect(
			screen.getByRole("switch", { name: labelRe("Avaliação") }),
		).toBeTruthy();
		for (const label of sysLabels.slice(1))
			expect(
				screen.getByRole("textbox", { name: labelRe(label) }),
			).toBeTruthy();
		const announced = Array.from(document.querySelectorAll("svg")).filter(
			(svg) => !svg.closest('[aria-hidden="true"]'),
		);
		expect(announced).toHaveLength(0);
	});

	it("AC-0017-27 an unanswered yes/no shows 'Não'", async () => {
		const avaliacao = field({ label: "Avaliação", type: "yes_no" });
		serveTemplateOf(entityTemplate(entity, [avaliacao]));

		await openNew(entity, h);

		expect(
			screen.getByRole("switch", { name: labelRe("Avaliação") }).textContent,
		).toBe(tr("view.no"));
		expect(tr("view.no")).toBe("Não");
	});

	it("AC-0017-28 an address shows its seven inputs in its place", async () => {
		const endereco = field({ label: "Endereço", type: "address" });
		const depois = field({ label: "Profissão", type: "text" });
		serveTemplateOf(entityTemplate(entity, [endereco, depois]));

		await openNew(entity, h);

		const group = screen.getByRole("group", { name: labelRe("Endereço") });
		const inputs = [
			...within(group).queryAllByRole("textbox"),
			...within(group).queryAllByRole("combobox"),
		];
		expect(inputs).toHaveLength(7);
		// in its place: after the system fields, before the next field
		expect(after(input(sysLabels[2] as string), group)).toBe(true);
		expect(after(group, input("Profissão"))).toBe(true);
	});

	it("SPEC-0017 §4.1 step 2: every empty input of an address hints what goes in it", async () => {
		serveTemplateOf(
			entityTemplate(entity, [field({ label: "Endereço", type: "address" })]),
		);
		await openNew(entity, h);

		const group = screen.getByRole("group", { name: "Endereço" });

		expect(
			within(group).getAllByPlaceholderText(tr("form.placeholder.empty")),
		).toHaveLength(6);
		expect(within(group).getByText(tr("form.placeholder.select"))).toBeTruthy();
	});

	it("AC-0017-31 the required note comes before the first field", async () => {
		serveTemplateOf(entityTemplate(entity, []));

		await openNew(entity, h);

		const note = screen.getByText(tr("form.requiredNote"));
		expect(tr("form.requiredNote")).toBe("Campos com * são obrigatórios");
		expect(pageHeader().contains(note)).toBe(false);
		expect(after(pageHeader(), note)).toBe(true);
		expect(after(note, input(sysLabels[1] as string))).toBe(true);
	});

	it("AC-0017-33 while the template loads the header has only the way back, above skeleton rows", async () => {
		on("GET", `/api/forms/${FORM_ID}`, never);

		render(entity, h, { mode: "create", formId: FORM_ID });

		const marker = await loadingMarker(tr("form.loading"));
		expectOnlyTheWayBack();
		expect(back().getAttribute("href")).toBe(h.adapter.listHref);
		expect(pageHeader().contains(marker[0] as Element)).toBe(false);
		expect(after(pageHeader(), marker[0] as Element)).toBe(true);
	});

	it("AC-0017-33 while the record loads, the edit page's way back leads to the details page (P-2)", async () => {
		h.state.read = () => never() as never;

		render(entity, h, { mode: "edit", recordId: RECORD_ID });

		await loadingMarker(tr("form.loading"));
		expectOnlyTheWayBack();
		expect(back().getAttribute("href")).toBe(h.adapter.viewHref(RECORD_ID));
	});

	it("AC-0017-33 after a load error the header has only the way back, and Tentar novamente loads again", async () => {
		on("GET", `/api/forms/${FORM_ID}`, {
			status: 500,
			body: { error: "unexpected" },
		});
		render(entity, h, { mode: "create", formId: FORM_ID });
		await screen.findByText(tr("form.loadError"));
		expectOnlyTheWayBack();
		expect(back().getAttribute("href")).toBe(h.adapter.listHref);
		serveTemplateOf(entityTemplate(entity, []));

		fireEvent.click(screen.getByRole("button", { name: tr("form.retry") }));

		await screen.findByLabelText(labelRe(nameLabel));
		expect(callsTo("GET", `/api/forms/${FORM_ID}`)).toHaveLength(2);
	});

	it("AC-0017-33 after a load error on the edit page the way back leads to the details page (P-2)", async () => {
		h.state.read = async () => ({ ok: false, error: "unexpected" });
		render(entity, h, { mode: "edit", recordId: RECORD_ID });

		await screen.findByText(tr("form.loadError"));

		expectOnlyTheWayBack();
		expect(back().getAttribute("href")).toBe(h.adapter.viewHref(RECORD_ID));
	});

	it("AC-0017-34 on the edit page of a record not found, the way back leads to the list (P-2)", async () => {
		render(entity, h, { mode: "edit", recordId: RECORD_ID });

		await screen.findByText(tr("form.notFound"));

		expectOnlyTheWayBack();
		expect(back().getAttribute("href")).toBe(h.adapter.listHref);
	});

	it("AC-0017-35 an archived template is unavailable, with only the way back", async () => {
		serveTemplateOf(
			entityTemplate(entity, [], { name: "Antigo", status: "archived" }),
		);

		render(entity, h, { mode: "create", formId: FORM_ID });

		await screen.findByText(tr("form.unavailable"));
		expectOnlyTheWayBack();
		expect(screen.queryByText("Antigo")).toBeNull();
	});

	it("AC-0017-35 after a save refused because the template was archived, the way back leads to the list, with no question", async () => {
		serveTemplateOf(entityTemplate(entity, []));
		h.state.create = async () => ({ ok: false, error: "form.archived" });
		await openNew(entity, h);
		fillSystem(entity);
		fireEvent.click(saveButton(entity));
		await screen.findByText(tr("form.unavailable"));
		expectOnlyTheWayBack();

		fireEvent.click(back());

		await waitFor(() =>
			expect(navigatedTo().join(" ")).toContain(h.adapter.listHref),
		);
	});

	it("AC-0017-36 the Tab order of the page is the way back, the name, Cancelar, Salvar and the first field", async () => {
		serveTemplateOf(entityTemplate(entity, []));
		await openNew(entity, h);

		const tabbable = Array.from(
			document.querySelectorAll<HTMLElement>(
				'a[href], button, input, textarea, select, [tabindex]:not([tabindex="-1"])',
			),
		).filter(
			(el) =>
				!(el as HTMLButtonElement).disabled &&
				el.getAttribute("tabindex") !== "-1",
		);

		expect(tabbable.slice(0, 5)).toEqual([
			back(),
			input(nameLabel),
			within(pageHeader()).getByRole("button", { name: tr("form.cancel") }),
			saveButton(entity),
			input(sysLabels[1] as string),
		]);
	});

	it("AC-0017-37 another tenant's template (404) is unavailable, and nothing of it shows", async () => {
		on("GET", `/api/forms/${FORM_ID}`, {
			status: 404,
			body: { error: "form.not-found" },
		});

		render(entity, h, { mode: "create", formId: FORM_ID });

		await screen.findByText(tr("form.unavailable"));
		expectOnlyTheWayBack();
		expect(back().getAttribute("href")).toBe(h.adapter.listHref);
		expect(screen.queryByText("Ficha")).toBeNull();
		expect(screen.queryAllByRole("textbox")).toHaveLength(0);
	});
});

// SPEC-0020: the leave dialog on the shared frame (SPEC-0003 AC-0003-49).
describe.each(ENTITIES)("SPEC-0020 the leave dialog (%s)", (entity) => {
	const tr = ENTITY[entity].tr;
	const sysLabels = ENTITY[entity].systemLabels;
	let h: FakeAdapter;
	beforeEach(() => {
		h = fakeAdapter(entity);
	});

	const leaveDialogGone = () =>
		waitFor(() =>
			expect(screen.queryByRole("dialog", { hidden: true })).toBeNull(),
		);

	async function openLeaveDialog() {
		serveTemplateOf(entityTemplate(entity, []));
		await openNew(entity, h);
		typeInto(sysLabels[0] as string, "Ana");
		fireEvent.click(screen.getByRole("button", { name: tr("form.cancel") }));
		return screen.findByRole("dialog");
	}

	it("AC-0020-10 uses the shared frame at its width", async () => {
		const dialog = await openLeaveDialog();

		expect(document.querySelector(".bg-blanket")).toBeTruthy();
		expect(
			within(dialog).getByRole("button", { name: "Fechar Esc" }),
		).toBeTruthy();
	});

	it("AC-0020-29 Escape closes it and keeps the page", async () => {
		await openLeaveDialog();

		fireEvent.keyDown(document.activeElement ?? document.body, {
			key: "Escape",
			code: "Escape",
		});

		await leaveDialogGone();
		expect(navigatedTo()).toHaveLength(0);
		expect(input(sysLabels[0] as string).value).toBe("Ana");
	});

	it("AC-0020-30 a backdrop press closes it and keeps the page", async () => {
		await openLeaveDialog();
		const backdrop = document.querySelector<HTMLElement>(".bg-blanket");
		if (!backdrop) throw new Error("no backdrop in the page");

		press(backdrop);

		await leaveDialogGone();
		expect(navigatedTo()).toHaveLength(0);
	});

	it("AC-0020-35 Back, then Cancelar: focus is on the field that had it", async () => {
		serveTemplateOf(entityTemplate(entity, []));
		await openNew(entity, h);
		typeInto(sysLabels[0] as string, "Ana");
		const typing = input(sysLabels[0] as string);
		act(() => typing.focus());

		// the browser's Back button: no control of the page opens the dialog
		act(() => window.history.back());
		const dialog = await screen.findByRole("dialog");
		fireEvent.click(within(dialog).getByRole("button", { name: "Cancelar" }));

		await leaveDialogGone();
		await waitFor(() => expect(document.activeElement).toBe(typing));
	});
});
