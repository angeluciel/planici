// SPEC-0014 W-apopover: the appointment details popover (4.3). AC-0014-57, -80 to
// -85, -122, -136, -164, -165, -178 and -179. The agenda page runs with the real
// appointments client (list + read), real components and real pt-BR messages; the
// BFF is faked by agenda-harness, whose header states the DOM contract (a block
// is a link that adds `appointment=<id>` to the address; the popover is a dialog
// named after the service with a "Fechar" button).
//
// Approximation: AC-0014-57 "opens next to the block" cannot be checked without
// layout; the test checks that the popover opens from that block and the address.
import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	address,
	appt,
	backend,
	blockNamed,
	DAVI,
	heading,
	openPopovers,
	plain,
	popover,
	press,
	pressEscape,
	pressOutside,
	renderAgenda,
	resetAgenda,
	resetApi,
	restoreBrowserZone,
	restoreScreen,
	serveAgenda,
	serveUnknownRead,
	serviceRow,
	setClock,
	setScreen,
	stubFetch,
} from "./agenda-harness";

vi.mock("axios", async (importOriginal) => {
	const mod = await importOriginal<typeof import("axios")>();
	const forms = await import("./forms-harness");
	forms.installAxiosAdapter(mod.default, mod.AxiosError);
	return mod;
});
vi.mock("@/i18n/navigation", async () =>
	(await import("./agenda-harness")).agendaI18nNavigation(),
);
vi.mock("next/navigation", async () =>
	(await import("./agenda-harness")).agendaNextNavigation(),
);

beforeEach(() => {
	resetApi();
	stubFetch();
	setClock();
	setScreen("wide");
});
afterEach(() => {
	resetAgenda();
	restoreScreen();
	restoreBrowserZone();
});

const DAY = "view=day&date=2026-12-01";
const LINK = "10:00 – 11:00, Sessão individual, Bia Lima";

/** Serves one appointment (with notes) and opens the agenda on its day; returns the appointment. */
function open(
	over: Parameters<typeof appt>[0] = {},
	options: { search?: string; read?: "ok" | "never" | number } = {},
) {
	const a = appt({ notes: "Trazer exames anteriores.", ...over });
	const b = backend({ appointments: [a], read: options.read ?? "ok" });
	serveAgenda(b);
	renderAgenda({ search: options.search ?? DAY });
	return { a, b };
}

/** Opens the popover the way a person does: select the appointment's block. */
async function openFromBlock(name = LINK) {
	press(await blockNamed(name));
	return popover();
}

describe("opening the popover (4.3 steps 1, 2)", () => {
	it("AC-0014-57 selecting a block opens that appointment's popover and puts appointment=<id> in the address", async () => {
		const { a } = open();

		const pop = await openFromBlock();

		expect(
			await within(pop).findByText("Trazer exames anteriores."),
		).toBeTruthy();
		expect(address().get("appointment")).toBe(a.id);
		// the agenda keeps its view and day
		expect(address().get("view")).toBe("day");
		expect(address().get("date")).toBe("2026-12-01");
	});

	it("AC-0014-80 the popover shows the service as title, the status, date, time range, client and notes", async () => {
		open();

		const pop = await openFromBlock();

		await within(pop).findByText("Trazer exames anteriores.");
		expect(screen.getByRole("dialog", { name: "Sessão individual" })).toBe(pop);
		const text = plain(pop.textContent);
		expect(text).toContain("Agendado");
		expect(text).toContain("Terça-feira, 1 de dezembro");
		expect(text).not.toContain("1 de dezembro de 2026");
		expect(text).toContain("10:00 – 11:00");
		expect(text).toContain("Bia Lima");
		// neither party is inactive here
		expect(within(pop).queryByText("Inativo")).toBeNull();
		expect(within(pop).queryByText("Arquivado")).toBeNull();
	});

	it("AC-0014-80 a confirmed appointment reads 'Confirmado'", async () => {
		open({ status: "confirmed" });

		const pop = await openFromBlock();

		expect(await within(pop).findByText("Confirmado")).toBeTruthy();
		expect(within(pop).queryByText("Agendado")).toBeNull();
	});

	it("AC-0014-80 an appointment with no notes shows no notes", async () => {
		open({ notes: null });

		const pop = await openFromBlock();

		await within(pop).findByText("Bia Lima");
		expect(plain(pop.textContent)).not.toContain("Trazer exames");
	});

	it("AC-0014-136 the time range is the appointment's own, 10:00 – 11:00, though the service now lasts 90 minutes", async () => {
		open({
			service: serviceRow("Sessão individual", { durationMinutes: 90 }),
			from: "10:00",
			to: "11:00",
		});

		const pop = await openFromBlock();

		await within(pop).findByText("Bia Lima");
		expect(plain(pop.textContent)).toContain("10:00 – 11:00");
		expect(plain(pop.textContent)).not.toContain("11:30");
	});

	it("AC-0014-85 a client inactivated after the appointment was made carries the 'Inativo' badge", async () => {
		open({ client: DAVI }, {});

		const pop = await openFromBlock(
			"10:00 – 11:00, Sessão individual, Davi Melo",
		);

		expect(await within(pop).findByText("Inativo")).toBeTruthy();
		expect(plain(pop.textContent)).toContain("Davi Melo");
		expect(within(pop).queryByText("Arquivado")).toBeNull();
	});

	it("AC-0014-122 a service archived after the appointment was made carries the 'Arquivado' badge", async () => {
		open({ service: serviceRow("Sessão individual", { status: "inactive" }) });

		const pop = await openFromBlock();

		expect(await within(pop).findByText("Arquivado")).toBeTruthy();
		expect(within(pop).queryByText("Inativo")).toBeNull();
	});

	it("AC-0014-84 the popover has no 'Editar' control and no cancel or delete control", async () => {
		open();

		const pop = await openFromBlock();

		await within(pop).findByText("Bia Lima");
		expect(
			within(pop).queryByRole("button", {
				name: /editar|cancelar|excluir|deletar|apagar/i,
			}),
		).toBeNull();
		expect(
			within(pop).queryByRole("link", {
				name: /editar|cancelar|excluir|deletar|apagar/i,
			}),
		).toBeNull();
		expect(within(pop).getByRole("button", { name: "Fechar" })).toBeTruthy();
	});
});

describe("loading the popover (4.3 step 5)", () => {
	it("AC-0014-81 opening /agenda?appointment=<id> shows the loading text in a live region", async () => {
		const a = appt({ notes: "Trazer exames anteriores." });
		const b = backend({ appointments: [a], read: "never" });
		serveAgenda(b);
		renderAgenda({ search: `appointment=${a.id}` });

		const loading = await screen.findByText("Carregando agendamento…");

		expect(loading.closest('[role="status"], [aria-live]')).not.toBeNull();
	});

	it("AC-0014-82 another tenant's appointment shows 'Agendamento não encontrado.' and the agenda behind it shows today", async () => {
		const foreignId = "9f8e7d6c-5b4a-4c3d-8e2f-1a0b9c8d7e6f";
		const b = backend();
		serveAgenda(b);
		serveUnknownRead(foreignId);
		renderAgenda({ search: `appointment=${foreignId}` });

		expect(await screen.findByText("Agendamento não encontrado.")).toBeTruthy();
		// today, 2026-11-27, in the default (week) view of a wide screen
		expect(await heading("22 – 28 de novembro de 2026")).toBeTruthy();
	});

	it("AC-0014-82 an unknown appointment in an address that names another week moves the agenda to today", async () => {
		const foreignId = "9f8e7d6c-5b4a-4c3d-8e2f-1a0b9c8d7e6f";
		const b = backend();
		serveAgenda(b);
		serveUnknownRead(foreignId);
		renderAgenda({
			search: `view=week&date=2026-12-10&appointment=${foreignId}`,
		});

		expect(await screen.findByText("Agendamento não encontrado.")).toBeTruthy();
		expect(await heading("22 – 28 de novembro de 2026")).toBeTruthy();
	});

	it("AC-0014-83 when reading fails the popover says so and offers 'Tentar novamente', which reads again", async () => {
		const { b } = open({}, { read: 500 });

		const pop = await openFromBlock();

		expect(
			await within(pop).findByText("Não foi possível carregar o agendamento."),
		).toBeTruthy();
		b.read = "ok";
		press(await within(pop).findByRole("button", { name: "Tentar novamente" }));

		expect(
			await within(pop).findByText("Trazer exames anteriores."),
		).toBeTruthy();
		expect(
			within(pop).queryByText("Não foi possível carregar o agendamento."),
		).toBeNull();
	});

	it("AC-0014-165 opening /agenda?appointment=<id> shows the period of its date with its popover open", async () => {
		const a = appt({ day: "2026-12-01", notes: "Trazer exames anteriores." });
		const b = backend({ appointments: [a] });
		serveAgenda(b);
		renderAgenda({ search: `appointment=${a.id}` });

		expect(await heading("29 de nov. – 5 de dez. de 2026")).toBeTruthy();
		const pop = await popover();
		expect(
			await within(pop).findByText("Trazer exames anteriores."),
		).toBeTruthy();
		expect(await blockNamed(LINK)).toBeTruthy();
		expect(address().get("appointment")).toBe(a.id);
	});

	it("AC-0014-165 keeps the view of the address: the day view of the appointment's date", async () => {
		const a = appt({ day: "2026-12-01", notes: "Trazer exames anteriores." });
		const b = backend({ appointments: [a] });
		serveAgenda(b);
		renderAgenda({ search: `view=day&appointment=${a.id}` });

		expect(await heading("terça-feira, 1 de dezembro de 2026")).toBeTruthy();
		expect(await popover()).toBeTruthy();
	});
});

describe("closing the popover (4.3 step 4)", () => {
	async function opened() {
		const { a, b } = open();
		const pop = await openFromBlock();
		await within(pop).findByText("Trazer exames anteriores.");
		expect(address().get("appointment")).toBe(a.id);
		return { a, b, pop };
	}

	it("AC-0014-164 the close button Fechar closes the popover and removes appointment from the address", async () => {
		const { pop } = await opened();

		press(within(pop).getByRole("button", { name: "Fechar" }));

		await waitFor(() => expect(openPopovers()).toHaveLength(0));
		expect(address().has("appointment")).toBe(false);
		expect(address().get("view")).toBe("day");
		expect(address().get("date")).toBe("2026-12-01");
	});

	it("AC-0014-178 Escape closes the popover and removes appointment from the address", async () => {
		const { pop } = await opened();

		pressEscape(pop);

		await waitFor(() => expect(openPopovers()).toHaveLength(0));
		expect(address().has("appointment")).toBe(false);
	});

	it("AC-0014-179 selecting an empty area outside the popover closes it and removes appointment from the address", async () => {
		await opened();

		pressOutside();

		await waitFor(() => expect(openPopovers()).toHaveLength(0));
		expect(address().has("appointment")).toBe(false);
	});

	it("AC-0014-164 the agenda is still there after the popover closes, with the block", async () => {
		const { pop } = await opened();

		press(within(pop).getByRole("button", { name: "Fechar" }));

		await waitFor(() => expect(openPopovers()).toHaveLength(0));
		expect(await blockNamed(LINK)).toBeTruthy();
	});
});
