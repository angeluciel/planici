// SPEC-0014 W-aview: AC-0014-45 to -56, -58 to -60, -90, -91, -93, -99, -103, -138,
// -166 to -171 and -175. The agenda page (4.1) runs with the real appointments
// client, real components and real pt-BR / en-US messages; the BFF is faked by
// agenda-harness, whose header states the intended component and DOM contract.
// Device zone America/Sao_Paulo (vitest.config.mts); clock 2026-11-27 12:00
// -03:00 unless a test sets another (fake Date only, so waitFor keeps real timers).
//
// Approximations (jsdom has no layout):
//  - AC-0014-103 "scrolled so the 06:00 hour is at the top": the scroll
//    container's scrollTop is read for three layouts (earliest appointment at
//    05:xx, 06:xx, none before 08:00); the tests assert it is linear in the hour
//    (scrollTop(6) - scrollTop(5) = (scrollTop(8) - scrollTop(6)) / 2), so they do
//    not need the hour height or an offset the page may add.
//  - AC-0014-90/-91 "shown from 00:00": the block's inline `top` is 0 on the day
//    the appointment is cut at midnight, and above 0 on the day before.
//  - AC-0014-170 "a line marks 10:12": the line is found by its label.
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	address,
	appt,
	backend,
	blockNamed,
	blocks,
	column,
	columns,
	heading,
	listed,
	newButton,
	newDialog,
	on,
	plain,
	press,
	renderAgenda,
	resetAgenda,
	resetApi,
	restoreBrowserZone,
	restoreScreen,
	retryButton,
	scrollOf,
	serveAgenda,
	serviceRow,
	setClock,
	setScreen,
	slots,
	slotTimes,
	stubFetch,
	weekOf60,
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
	// the matchMedia fake must exist before the page mounts
	setScreen("wide");
});
afterEach(() => {
	resetAgenda();
	restoreScreen();
	restoreBrowserZone();
});

const DAY = "view=day&date=2026-12-01";
const WEEK = "view=week&date=2026-12-01";

/** Serves a backend with `appointments`, then renders /agenda?<search>. */
function open(
	search: string,
	appointments = [] as ReturnType<typeof appt>[],
	options: {
		locale?: "pt-BR" | "en-US";
		timeFormat?: "auto" | "24h" | "12h";
	} = {},
) {
	const b = backend({ appointments });
	serveAgenda(b);
	renderAgenda({ search, ...options });
	return b;
}

/** The inline `top` of a block, read on the block or the nearest ancestor that sets it. */
function topOf(block: HTMLElement): number {
	for (let el: HTMLElement | null = block; el; el = el.parentElement) {
		if (el.style.top !== "") return Number.parseFloat(el.style.top);
	}
	throw new Error("the block has no inline top");
}

describe("states of the agenda (4.1 step 7)", () => {
	it("AC-0014-45 while the appointments have not arrived the grid shows placeholder blocks and 'Carregando agenda…' is announced", async () => {
		const b = backend({ list: "never" });
		serveAgenda(b);
		renderAgenda({ search: DAY });

		const status = await screen.findByText("Carregando agenda…");
		expect(status.closest('[role="status"], [aria-live]')).not.toBeNull();
		expect(screen.getAllByTestId("agenda-placeholder").length).toBeGreaterThan(
			0,
		);
		expect(blocks()).toHaveLength(0);
	});

	it("AC-0014-46 an empty day keeps the grid and shows the card with its hint", async () => {
		open(DAY);

		expect(
			await screen.findByText("Nenhum agendamento neste dia"),
		).toBeTruthy();
		expect(
			screen.getByText("Clique em um horário livre para agendar."),
		).toBeTruthy();
		expect(scrollOf()).toBeTruthy();
		// the whole day, 00:00 to 24:00, is still there to select
		expect(slots()).toHaveLength(48);
	});

	it("AC-0014-47 an empty week keeps the grid and shows the week card", async () => {
		open(WEEK);

		expect(
			await screen.findByText("Nenhum agendamento nesta semana"),
		).toBeTruthy();
		expect(
			screen.getByText("Clique em um horário livre para agendar."),
		).toBeTruthy();
		expect(scrollOf()).toBeTruthy();
		expect(columns()).toHaveLength(7);
		expect(screen.queryByText("Nenhum agendamento neste dia")).toBeNull();
	});

	it("AC-0014-48 when listing fails no block is shown, and the error card offers 'Tentar novamente'", async () => {
		const b = backend({ appointments: [appt()], list: 500 });
		serveAgenda(b);
		renderAgenda({ search: DAY });

		expect(
			await screen.findByText("Não foi possível carregar a agenda."),
		).toBeTruthy();
		expect(await retryButton()).toBeTruthy();
		expect(blocks()).toHaveLength(0);
		expect(screen.queryByText("Nenhum agendamento neste dia")).toBeNull();
	});

	it("AC-0014-49 'Tentar novamente' loads the period again", async () => {
		const b = backend({ appointments: [appt()], list: 500 });
		serveAgenda(b);
		renderAgenda({ search: DAY });
		press(await retryButton());
		// still failing: the error stays
		await screen.findByText("Não foi possível carregar a agenda.");

		b.list = "ok";
		press(await retryButton());

		expect(
			await blockNamed("10:00 – 11:00, Sessão individual, Bia Lima"),
		).toBeTruthy();
		expect(
			screen.queryByText("Não foi possível carregar a agenda."),
		).toBeNull();
	});

	it("AC-0014-58 when the second page of a period fails, no block is shown and the error state shows", async () => {
		const b = backend({ appointments: weekOf60(), failCursor: "c50" });
		serveAgenda(b);
		renderAgenda({ search: WEEK });

		expect(
			await screen.findByText("Não foi possível carregar a agenda."),
		).toBeTruthy();
		expect(await retryButton()).toBeTruthy();
		expect(blocks()).toHaveLength(0);
	});

	it("AC-0014-59 every page of a 60-appointment week is loaded: 60 blocks", async () => {
		open(WEEK, weekOf60());

		await waitFor(() => expect(blocks()).toHaveLength(60), { timeout: 5000 });
		expect(
			screen.queryByText("Não foi possível carregar a agenda."),
		).toBeNull();
	});
});

describe("blocks (4.1 step 5)", () => {
	it("AC-0014-50 a block reads its time range, service and client, and is a link named after all three", async () => {
		open(DAY, [appt({ from: "10:00", to: "11:00" })]);

		const block = await blockNamed(
			"10:00 – 11:00, Sessão individual, Bia Lima",
		);

		expect(block.tagName).toBe("A");
		const text = plain(block.textContent);
		expect(text).toContain("10:00 – 11:00");
		expect(text).toContain("Sessão individual");
		expect(text).toContain("Bia Lima");
	});

	it("AC-0014-60 keyboard focus reaches the 09:00 block before the 15:00 block, whatever order the API listed them in", async () => {
		const b = backend({
			appointments: [
				appt({ from: "15:00", to: "16:00" }),
				appt({ from: "09:00", to: "10:00" }),
			],
		});
		serveAgenda(b);
		// the API sorts by start; a page that arrives in another order must still be read in start order
		on("GET", "/api/appointments", {
			status: 200,
			body: {
				appointments: b.appointments.map(listed),
				nextCursor: null,
			},
		});
		renderAgenda({ search: DAY });

		await waitFor(() => expect(blocks()).toHaveLength(2));

		const [first, second] = blocks();
		expect(
			plain(first?.getAttribute("aria-label") ?? first?.textContent),
		).toMatch(/^09:00/);
		expect(
			plain(second?.getAttribute("aria-label") ?? second?.textContent),
		).toMatch(/^15:00/);
		// both are in the tab order, none ahead of the page's own order
		expect(blocks().every((el) => el.tabIndex === 0)).toBe(true);
	});

	it("AC-0014-175 in en-US with no time-format setting the block shows 2:30 PM – 3:00 PM", async () => {
		open(DAY, [appt({ from: "14:30", to: "15:00" })], { locale: "en-US" });

		expect(
			await blockNamed("2:30 PM – 3:00 PM, Sessão individual, Bia Lima"),
		).toBeTruthy();
	});

	it("AC-0014-175 in pt-BR the same appointment shows 24-hour time", async () => {
		open(DAY, [appt({ from: "14:30", to: "15:00" })]);

		expect(
			await blockNamed("14:30 – 15:00, Sessão individual, Bia Lima"),
		).toBeTruthy();
	});
});

// SPEC-0011 R15, AC-0011-96: the account's time format decides how the Agenda
// shows its times; "Automático" follows the interface language (SPEC-0014 Q21).
describe("the account's time format (SPEC-0011 R15)", () => {
	it.each([
		{
			format: "auto" as const,
			label: "Automático",
			locale: "pt-BR" as const,
			shown: "14:30 – 15:00",
		},
		{
			format: "auto" as const,
			label: "Automático",
			locale: "en-US" as const,
			shown: "2:30 PM – 3:00 PM",
		},
		{
			format: "24h" as const,
			label: "24 horas",
			locale: "en-US" as const,
			shown: "14:30 – 15:00",
		},
		{
			format: "12h" as const,
			label: "12 horas",
			locale: "pt-BR" as const,
			shown: "2:30 PM – 3:00 PM",
		},
	])("AC-0011-96 uses the account time format ($label, $locale shows $shown)", async ({
		format,
		locale,
		shown,
	}) => {
		open(DAY, [appt({ from: "14:30", to: "15:00" })], {
			locale,
			timeFormat: format,
		});

		expect(
			await blockNamed(`${shown}, Sessão individual, Bia Lima`),
		).toBeTruthy();
	});
});

describe("navigation of the period (4.1 step 3)", () => {
	it("AC-0014-51 'Próximo dia' shows the next day and keeps it in the address", async () => {
		open(DAY);
		await heading("terça-feira, 1 de dezembro de 2026");

		press(await screen.findByRole("button", { name: "Próximo dia" }));

		expect(await heading("quarta-feira, 2 de dezembro de 2026")).toBeTruthy();
		expect(address().get("view")).toBe("day");
		expect(address().get("date")).toBe("2026-12-02");
	});

	it("AC-0014-51 'Dia anterior' shows the day before", async () => {
		open(DAY);

		press(await screen.findByRole("button", { name: "Dia anterior" }));

		expect(await heading("segunda-feira, 30 de novembro de 2026")).toBeTruthy();
		expect(address().get("date")).toBe("2026-11-30");
	});

	it("AC-0014-52 'Hoje' shows today in the day view", async () => {
		open(DAY);
		await heading("terça-feira, 1 de dezembro de 2026");

		press(await screen.findByRole("button", { name: "Hoje" }));

		expect(await heading("sexta-feira, 27 de novembro de 2026")).toBeTruthy();
		expect(address().get("view")).toBe("day");
		expect(address().get("date")).toBe("2026-11-27");
	});

	it("AC-0014-53 'Próxima semana' shows the next week and keeps a date of it in the address", async () => {
		open(WEEK);
		await heading("29 de nov. – 5 de dez. de 2026");

		press(await screen.findByRole("button", { name: "Próxima semana" }));

		expect(await heading("6 – 12 de dezembro de 2026")).toBeTruthy();
		expect(address().get("view")).toBe("week");
		const date = address().get("date") ?? "";
		expect(date >= "2026-12-06" && date <= "2026-12-12").toBe(true);
	});

	it("AC-0014-53 'Semana anterior' shows the week before", async () => {
		open(WEEK);

		press(await screen.findByRole("button", { name: "Semana anterior" }));

		expect(await heading("22 – 28 de novembro de 2026")).toBeTruthy();
	});

	it("AC-0014-54 choosing 'Semana' in the day view shows the week holding that day, Sunday to Saturday", async () => {
		open(DAY);
		await heading("terça-feira, 1 de dezembro de 2026");
		expect(columns()).toHaveLength(1);

		press(await screen.findByRole("radio", { name: "Semana" }));

		expect(await heading("29 de nov. – 5 de dez. de 2026")).toBeTruthy();
		expect(columns().map((c) => c.getAttribute("data-testid"))).toEqual(
			[
				"2026-11-29",
				"2026-11-30",
				"2026-12-01",
				"2026-12-02",
				"2026-12-03",
				"2026-12-04",
				"2026-12-05",
			].map((d) => `agenda-column-${d}`),
		);
		expect(address().get("view")).toBe("week");
	});

	it("AC-0014-54 choosing 'Dia' in the week view keeps the date", async () => {
		open(WEEK);
		await heading("29 de nov. – 5 de dez. de 2026");

		press(await screen.findByRole("radio", { name: "Dia" }));

		expect(await heading("terça-feira, 1 de dezembro de 2026")).toBeTruthy();
		expect(columns()).toHaveLength(1);
	});

	it("AC-0014-55 reloading the week view shows the week of 2026-11-29 to 2026-12-05 again", async () => {
		open(WEEK);
		await heading("29 de nov. – 5 de dez. de 2026");

		// the address survives; the page is mounted again, as a reload does
		cleanup();
		serveAgenda(backend());
		renderAgenda();

		expect(await heading("29 de nov. – 5 de dez. de 2026")).toBeTruthy();
		expect(columns()).toHaveLength(7);
		expect(column("2026-11-29")).toBeTruthy();
		expect(column("2026-12-05")).toBeTruthy();
	});

	it("AC-0014-55 after moving to the next week, a reload shows that week", async () => {
		open(WEEK);
		press(await screen.findByRole("button", { name: "Próxima semana" }));
		await heading("6 – 12 de dezembro de 2026");

		cleanup();
		serveAgenda(backend());
		renderAgenda();

		expect(await heading("6 – 12 de dezembro de 2026")).toBeTruthy();
	});

	it("AC-0014-56 on a narrow screen an unreadable view and date fall back to the day view of today, with no error", async () => {
		setScreen("narrow");
		open("view=month&date=2026-13-45");

		expect(await heading("sexta-feira, 27 de novembro de 2026")).toBeTruthy();
		expect(columns()).toHaveLength(1);
		expect(screen.queryByRole("alert")).toBeNull();
		expect(screen.queryByText(/não foi possível/i)).toBeNull();
	});

	it("AC-0014-56 on a wide screen the same address opens today's week", async () => {
		open("view=month&date=2026-13-45");

		expect(await heading("22 – 28 de novembro de 2026")).toBeTruthy();
		expect(screen.queryByRole("alert")).toBeNull();
	});

	it("AC-0014-93 at 22:00 on 2026-11-27 in America/Sao_Paulo, a narrow screen opens the day view of 2026-11-27, not the UTC 28th", async () => {
		setClock("2026-11-27T22:00:00-03:00");
		setScreen("narrow");
		open("");

		expect(await heading("sexta-feira, 27 de novembro de 2026")).toBeTruthy();
	});

	it("AC-0014-99 on a wide screen today's week runs Sunday to Saturday and today's column is highlighted", async () => {
		setClock("2026-12-01T12:00:00-03:00");
		open("");

		await heading("29 de nov. – 5 de dez. de 2026");
		expect(columns().map((c) => c.getAttribute("data-testid"))).toEqual(
			[
				"2026-11-29",
				"2026-11-30",
				"2026-12-01",
				"2026-12-02",
				"2026-12-03",
				"2026-12-04",
				"2026-12-05",
			].map((d) => `agenda-column-${d}`),
		);
		for (const day of [
			"2026-11-29",
			"2026-11-30",
			"2026-12-02",
			"2026-12-05",
		]) {
			expect(column(day).querySelector('[aria-current="date"]')).toBeNull();
		}
		expect(
			column("2026-12-01").querySelector('[aria-current="date"]'),
		).not.toBeNull();
	});
});

describe("the grid (4.1 steps 4 to 6)", () => {
	// scrollTop of the grid once an appointment-bearing day has loaded
	async function scrollWithEarliest(earliest: string | null) {
		const list = [appt({ from: "14:00", to: "15:00" })];
		if (earliest) {
			const [h, m] = earliest.split(":").map(Number);
			const end = `${String(h).padStart(2, "0")}:${String((m ?? 0) + 15).padStart(2, "0")}`;
			list.unshift(appt({ from: earliest, to: end }));
		}
		open(DAY, list);
		await waitFor(() => expect(blocks()).toHaveLength(list.length));
		await waitFor(() => expect(scrollOf().scrollTop).toBeGreaterThan(0));
		const top = scrollOf().scrollTop;
		cleanup();
		resetApi();
		stubFetch();
		return top;
	}

	it("AC-0014-103 with appointments only at 06:30 and 14:00 the grid is scrolled so the 06:00 hour is at the top", async () => {
		const at5 = await scrollWithEarliest("05:10");
		const at6 = await scrollWithEarliest("06:30");
		// nothing before 08:00: the grid opens with 08:00 at the top
		const at8 = await scrollWithEarliest(null);

		expect(at5).toBeLessThan(at6);
		expect(at6).toBeLessThan(at8);
		// linear in the hour: the 5-to-6 step is half the 6-to-8 step
		expect(Math.abs((at6 - at5) * 2 - (at8 - at6))).toBeLessThanOrEqual(2);
	});

	it("AC-0014-103 an appointment later than 08:00 does not move the opening scroll off 08:00", async () => {
		const at8 = await scrollWithEarliest(null);
		const at9 = await scrollWithEarliest("09:30");

		expect(at9).toBe(at8);
	});

	it("AC-0014-138 half-hours that an appointment overlaps are not offered; the ones around it are", async () => {
		const small = serviceRow("Retoque", { durationMinutes: 30 });
		open(DAY, [
			appt({
				from: "10:15",
				to: "10:45",
				service: small,
			}),
		]);
		await blockNamed("10:15 – 10:45, Retoque, Bia Lima");

		const times = slotTimes();
		expect(times).not.toContain("10:00");
		expect(times).not.toContain("10:30");
		expect(times).toContain("09:30");
		expect(times).toContain("11:00");
		expect(times).toHaveLength(46);
	});

	it("AC-0014-138 an appointment ending exactly on the half-hour leaves the next one offered", async () => {
		open(DAY, [appt({ from: "10:00", to: "11:00" })]);
		await blockNamed("10:00 – 11:00, Sessão individual, Bia Lima");

		const times = slotTimes();
		expect(times).not.toContain("10:00");
		expect(times).not.toContain("10:30");
		expect(times).toContain("09:30");
		expect(times).toContain("11:00");
	});

	it("AC-0014-90 an appointment from 23:30 to 00:30 on the day it starts reads '23:30 – 00:30' and sits below the top of the day", async () => {
		open("view=day&date=2026-11-30", [
			appt({
				startsAt: "2026-12-01T02:30:00.000Z",
				endsAt: "2026-12-01T03:30:00.000Z",
			}),
		]);

		const block = await blockNamed(
			"23:30 – 00:30, Sessão individual, Bia Lima",
		);

		expect(topOf(block)).toBeGreaterThan(0);
	});

	it("AC-0014-91 the next day shows the same appointment from 00:00, still reading '23:30 – 00:30'", async () => {
		open(DAY, [
			appt({
				startsAt: "2026-12-01T02:30:00.000Z",
				endsAt: "2026-12-01T03:30:00.000Z",
			}),
		]);

		const block = await blockNamed(
			"23:30 – 00:30, Sessão individual, Bia Lima",
		);

		expect(topOf(block)).toBe(0);
	});

	it("AC-0014-170 the line of the current time is in today's column only, labelled 10:12", async () => {
		setClock("2026-11-27T10:12:00-03:00");
		open("view=week&date=2026-11-27");
		await heading("22 – 28 de novembro de 2026");

		const lines = await screen.findAllByLabelText("Agora, 10:12");

		expect(lines).toHaveLength(1);
		expect(plain(lines[0]?.textContent)).toBe("10:12");
		expect(within(column("2026-11-27")).getByLabelText("Agora, 10:12")).toBe(
			lines[0],
		);
		for (const day of [
			"2026-11-22",
			"2026-11-23",
			"2026-11-26",
			"2026-11-28",
		]) {
			expect(within(column(day)).queryByLabelText(/^Agora, /)).toBeNull();
		}
	});
});

describe("narrow screens (R11, 4.1 step 3)", () => {
	beforeEach(() => setScreen("narrow"));

	const dayNumbers = () =>
		within(screen.getByTestId("agenda-strip"))
			.getAllByRole("button")
			.map((b) => /\d+/.exec(plain(b.textContent))?.[0]);

	it("AC-0014-166 a strip shows the days 29 to 5 with 1 highlighted, and a dot only on days with appointments", async () => {
		open(DAY, [appt({ day: "2026-12-02" })]);
		await heading("terça-feira, 1 de dezembro de 2026");

		const strip = within(await screen.findByTestId("agenda-strip"));
		expect(dayNumbers()).toEqual(["29", "30", "1", "2", "3", "4", "5"]);
		const buttons = strip.getAllByRole("button");
		const byNumber = (n: string) =>
			buttons.find(
				(b) => /\d+/.exec(plain(b.textContent))?.[0] === n,
			) as HTMLElement;
		const hasDot = (b: HTMLElement) =>
			/, com agendamentos$/.test(
				plain(b.getAttribute("aria-label") ?? b.textContent),
			);

		expect(byNumber("1").getAttribute("aria-current")).toBe("date");
		for (const other of ["29", "30", "2", "3", "4", "5"]) {
			expect(byNumber(other).getAttribute("aria-current")).toBeNull();
		}
		await waitFor(() => expect(hasDot(byNumber("2"))).toBe(true));
		expect(hasDot(byNumber("3"))).toBe(false);
		expect(hasDot(byNumber("1"))).toBe(false);
	});

	it("AC-0014-167 selecting the day 2 in the strip shows that day and keeps it in the address", async () => {
		open(DAY);
		await heading("terça-feira, 1 de dezembro de 2026");

		const strip = within(await screen.findByTestId("agenda-strip"));
		press(
			strip
				.getAllByRole("button")
				.find(
					(b) => /\d+/.exec(plain(b.textContent))?.[0] === "2",
				) as HTMLElement,
		);

		expect(await heading("quarta-feira, 2 de dezembro de 2026")).toBeTruthy();
		expect(address().get("date")).toBe("2026-12-02");
		expect(address().get("view")).toBe("day");
	});

	it("AC-0014-168 the week view of the address opens the day view of that date, with no Semana / Dia switch", async () => {
		open(WEEK);

		expect(await heading("terça-feira, 1 de dezembro de 2026")).toBeTruthy();
		expect(columns()).toHaveLength(1);
		expect(screen.queryByRole("radio", { name: "Semana" })).toBeNull();
		expect(screen.queryByRole("radio", { name: "Dia" })).toBeNull();
	});

	it("AC-0014-169 the heading is followed by the count of the day's appointments: '3 agendamentos'", async () => {
		open(DAY, [
			appt({ from: "09:00", to: "10:00" }),
			appt({ from: "11:00", to: "12:00" }),
			appt({ from: "15:00", to: "16:00" }),
		]);

		expect(await screen.findByText("3 agendamentos")).toBeTruthy();
	});

	it("AC-0014-169 one appointment reads '1 agendamento', and none leaves the count out", async () => {
		open(DAY, [appt({ from: "09:00", to: "10:00" })]);
		expect(await screen.findByText("1 agendamento")).toBeTruthy();
		cleanup();
		resetApi();
		stubFetch();

		open(DAY, []);
		await screen.findByText("Nenhum agendamento neste dia");
		expect(screen.queryByText(/^\d+ agendamentos?$/)).toBeNull();
	});

	it("AC-0014-171 a floating button named 'Novo agendamento' is shown, and pressing it opens the dialog", async () => {
		open("");

		press(await newButton());

		expect(await newDialog()).toBeTruthy();
	});
});
