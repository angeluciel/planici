// SPEC-0014 W-adialog: the new appointment dialog (4.2). AC-0014-61 to -79, -92,
// -101, -111 to -121, -135, -152 to -163, -172, -173 and -176. The page runs with
// the real appointments client, the real pickers over the existing client and
// service lists, and the real pt-BR messages; the BFF is faked by agenda-harness
// (whose header states the DOM contract: role names, Data as a date picker typed
// by parts (SPEC-0023), times as HH:mm). The describe at the end is SPEC-0023 D:
// AC-0023-03, -14 to -20, -24 to -28, -37 and -39.
//
// Approximation (jsdom does not truncate): AC-0014-162 "Observações holds the
// first 2000 characters" is checked as the textarea's maxLength of 2000, which a
// browser enforces while typing, and by a 2000-character text being kept whole.
import {
	act,
	fireEvent,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	ANA_PRADO,
	address,
	appt,
	type Backend,
	BIA,
	backend,
	blockNamed,
	calendarButton,
	callsTo,
	choose,
	chooseDay,
	clearDate,
	column,
	createCalls,
	DAVI,
	dateParts,
	dateText,
	disabled,
	field,
	fillDialog,
	heading,
	listedRangeCovering,
	never,
	newButton,
	newDialog,
	openCalendar,
	openNewDialog,
	openPicker,
	openPickerWithOptions,
	options,
	optionTexts,
	picker,
	plain,
	press,
	pressEscape,
	pressOutside,
	renderAgenda,
	resetAgenda,
	resetApi,
	restoreBrowserZone,
	restoreScreen,
	retryButton,
	SESSAO,
	serveAgenda,
	serviceRow,
	setBrowserZone,
	setClock,
	setScreen,
	settle,
	stubFetch,
	submitButton,
	typeDate,
	typeDigits,
	typeInto,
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
const WEEK = "view=week&date=2026-12-01";
const LONGA = serviceRow("Sessão longa", {
	durationMinutes: 180,
	priceCents: 40000,
});

/** A backend with fresh copies of the usual people and service, so a test may flip their status. */
function tenant(over: Partial<Backend> = {}) {
	const bia = { ...BIA };
	const sessao = { ...SESSAO };
	const b = backend({
		clients: [bia, { ...ANA_PRADO }, { ...DAVI }],
		services: [sessao, { ...LONGA }],
		...over,
	});
	return { b, bia, sessao };
}

/** Serves `b`, renders /agenda?<search> and opens the dialog with "Novo agendamento". */
async function openDialog(b: Backend, search = DAY) {
	serveAgenda(b);
	renderAgenda({ search });
	return openNewDialog();
}

const FILLED = {
	client: "Bia Lima",
	service: "Sessão individual",
	date: "01/12/2026",
	start: "10:00",
	end: "11:00",
};

const fieldValues = (dialog: HTMLElement) => ({
	client: picker(dialog, "Cliente").value,
	service: picker(dialog, "Serviço").value,
	date: dateText(dialog),
	start: field(dialog, "Início").value,
	end: field(dialog, "Fim").value,
	notes: field(dialog, "Observações").value,
});

const toast = (text: string) => screen.findByText(text);
const bodyOf = (n = 0) =>
	createCalls()[n]?.body as Record<string, unknown> | undefined;

describe("typing Início and Fim (4.2 step 4)", () => {
	it.each([
		["pt-BR", "Novo agendamento", /^Início\b/, /^Fim\b/],
		["en-US", "New appointment", /^Start\b/, /^End\b/],
	] as const)("AC-0014-180 in %s both show HH:mm while empty", async (locale, name, start, end) => {
		const { b } = tenant();
		serveAgenda(b);
		renderAgenda({ locale, search: DAY });
		press(await screen.findByRole("button", { name }));
		const dialog = await screen.findByRole("dialog", { name });

		for (const label of [start, end]) {
			const input = within(dialog).getByLabelText(label) as HTMLInputElement;
			expect(input.value).toBe("");
			expect(input.placeholder).toBe("HH:mm");
		}
	});

	it.each([
		"Início",
		"Fim",
	])("AC-0014-181, -182 %s places the colon as digits are typed and erased", async (label) => {
		const { b } = tenant();
		const input = field(await openDialog(b), label);

		const shown = ["1", "4", "0", "0", "5", "h"].map((key) => {
			typeInto(input, input.value + key);
			return input.value;
		});
		expect(shown).toEqual(["1", "14", "1:40", "14:00", "14:00", "14:00"]);

		typeInto(input, input.value.slice(0, -1));
		expect(input.value).toBe("1:40");
		typeInto(input, input.value.slice(0, -1));
		expect(input.value).toBe("14");
	});

	it("AC-0014-181 a digit typed in the middle keeps the cursor after it", async () => {
		const { b } = tenant();
		const input = field(await openDialog(b), "Início");
		typeInto(input, "130");
		expect(input.value).toBe("1:30");

		// 4 typed between 3 and 0: "1:340" becomes "13:40", cursor still after the 4
		fireEvent.change(input, {
			target: { value: "1:340", selectionStart: 4, selectionEnd: 4 },
		});

		expect(input.value).toBe("13:40");
		expect(input.selectionStart).toBe(4);
	});
});

describe("opening the dialog (4.2 step 1)", () => {
	it("AC-0014-61 'Novo agendamento' opens the dialog with Data of the shown day, Início and Fim empty, and the address unchanged", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);

		expect(dateText(dialog)).toBe("01/12/2026");
		expect(field(dialog, "Início").value).toBe("");
		expect(field(dialog, "Fim").value).toBe("");
		expect(address().get("view")).toBe("day");
		expect(address().get("date")).toBe("2026-12-01");
		expect(address().has("appointment")).toBe(false);
		// the agenda is still there behind it
		expect(screen.getByTestId("agenda-scroll")).toBeTruthy();
	});

	it("AC-0014-61 the dialog has the fields Cliente, Serviço, Data, Início, Fim and Observações, and the buttons Agendar, Voltar and Fechar", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);

		expect(picker(dialog, "Cliente").placeholder).toBe("Buscar cliente");
		expect(picker(dialog, "Serviço").placeholder).toBe("Escolher serviço");
		expect(field(dialog, "Observações").placeholder).toBe("Opcional");
		for (const name of ["Agendar", "Voltar", "Fechar Esc"]) {
			expect(within(dialog).getByRole("button", { name })).toBeTruthy();
		}
	});

	it("AC-0014-62 in the week view of 2026-12-10, with today outside it, Data is the week's Sunday, 06/12/2026", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b, "view=week&date=2026-12-10");

		expect(dateText(dialog)).toBe("06/12/2026");
	});

	it("AC-0014-176 in the week view of the week that holds today (a Tuesday), Data is today", async () => {
		setClock("2026-12-01T12:00:00-03:00");
		const { b } = tenant();
		const dialog = await openDialog(b, WEEK);

		expect(dateText(dialog)).toBe("01/12/2026");
	});

	it("AC-0014-101 selecting the empty half-hour at 14:30 opens the dialog with Data 01/12/2026 and Início 14:30", async () => {
		const { b } = tenant();
		serveAgenda(b);
		renderAgenda({ search: DAY });

		press(
			await screen.findByRole("button", { name: "Novo agendamento às 14:30" }),
		);

		const dialog = await newDialog();
		expect(dateText(dialog)).toBe("01/12/2026");
		expect(field(dialog, "Início").value).toBe("14:30");
		expect(address().get("date")).toBe("2026-12-01");
	});
});

describe("the client picker (4.2 step 2, 9)", () => {
	it("AC-0014-63 lists the active clients by name with their e-mail, and not the inactive one", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);

		await openPickerWithOptions(dialog, "Cliente");

		const [first, second] = options();
		expect(options()).toHaveLength(2);
		expect(plain(first?.textContent)).toContain("Ana Prado");
		expect(plain(first?.textContent)).toContain("ana.prado@example.com");
		expect(plain(second?.textContent)).toContain("Bia Lima");
		expect(plain(second?.textContent)).toContain("bia@example.com");
		expect(screen.queryByText(/Davi Melo/)).toBeNull();
		expect(callsTo("GET", "/api/clients")[0]?.query.get("status")).toBe(
			"active",
		);
	});

	it("AC-0014-64 typing 'bi' lists 'Bia Lima' and not 'Ana Prado'", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);
		await openPickerWithOptions(dialog, "Cliente");

		typeInto(picker(dialog, "Cliente"), "bi");

		await waitFor(() => {
			expect(options()).toHaveLength(1);
			expect(plain(options()[0]?.textContent)).toContain("Bia Lima");
		});
		expect(screen.queryByText(/Ana Prado/)).toBeNull();
		expect(
			callsTo("GET", "/api/clients").some((c) => c.query.get("q") === "bi"),
		).toBe(true);
	});

	it("AC-0014-65 typing 'b' shows 'Digite ao menos 2 caracteres para buscar.' and sends no search", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);
		await openPickerWithOptions(dialog, "Cliente");

		typeInto(picker(dialog, "Cliente"), "b");
		await settle();

		expect(
			await screen.findByText("Digite ao menos 2 caracteres para buscar."),
		).toBeTruthy();
		expect(
			callsTo("GET", "/api/clients").some(
				(c) => (c.query.get("q") ?? "").length === 1,
			),
		).toBe(false);
	});

	it("AC-0014-119 typing 'zz' shows 'Nenhum cliente encontrado para “zz”.' and lists no client", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);
		await openPickerWithOptions(dialog, "Cliente");

		typeInto(picker(dialog, "Cliente"), "zz");

		expect(
			await screen.findByText("Nenhum cliente encontrado para “zz”."),
		).toBeTruthy();
		expect(options()).toHaveLength(0);
	});

	it("AC-0014-67 with no active client the picker says so and links to /clients", async () => {
		const { b } = tenant({ clients: [{ ...DAVI }] });
		const dialog = await openDialog(b);

		openPicker(picker(dialog, "Cliente"));

		expect(
			await screen.findByText(
				"Nenhum cliente ativo. Cadastre um cliente para agendar.",
			),
		).toBeTruthy();
		const link = screen.getByRole("link", { name: "Cadastrar cliente" });
		expect(link.getAttribute("href")).toMatch(/\/clients$/);
	});

	it("AC-0014-69 while the clients load the picker shows 'Carregando clientes…'", async () => {
		const { b } = tenant({ clientsList: "never" });
		const dialog = await openDialog(b);

		openPicker(picker(dialog, "Cliente"));

		expect(await screen.findByText("Carregando clientes…")).toBeTruthy();
	});

	it("AC-0014-70 when loading the clients fails the picker says so and offers 'Tentar novamente'", async () => {
		const { b } = tenant({ clientsList: 500 });
		const dialog = await openDialog(b);

		openPicker(picker(dialog, "Cliente"));

		expect(
			await screen.findByText("Não foi possível carregar os clientes."),
		).toBeTruthy();
		expect(await retryButton()).toBeTruthy();
	});

	it("AC-0014-116 'Tentar novamente' in the picker lists the clients once loading works, and the error is gone", async () => {
		const { b } = tenant({ clientsList: 500 });
		const dialog = await openDialog(b);
		openPicker(picker(dialog, "Cliente"));
		await screen.findByText("Não foi possível carregar os clientes.");

		b.clientsList = "ok";
		press(await retryButton());

		await waitFor(() => {
			const bia = options().find((o) =>
				plain(o.textContent).includes("Bia Lima"),
			);
			expect(plain(bia?.textContent)).toContain("bia@example.com");
		});
		expect(
			screen.queryByText("Não foi possível carregar os clientes."),
		).toBeNull();
	});
});

describe("the service picker (4.2 step 3, 9)", () => {
	it("AC-0014-66 lists the active services with their duration and price, and not the archived one", async () => {
		const { b } = tenant({
			services: [
				serviceRow("Sessão individual", {
					durationMinutes: 90,
					priceCents: 15000,
				}),
				serviceRow("Avaliação antiga", { status: "inactive" }),
			],
		});
		const dialog = await openDialog(b);

		await openPickerWithOptions(dialog, "Serviço");

		expect(options()).toHaveLength(1);
		const text = plain(options()[0]?.textContent);
		expect(text).toContain("Sessão individual");
		expect(text).toContain("1h 30min");
		expect(text).toContain("R$ 150,00");
		expect(screen.queryByText(/Avaliação antiga/)).toBeNull();
		expect(callsTo("GET", "/api/services")[0]?.query.get("status")).toBe(
			"active",
		);
	});

	it("AC-0014-118 typing 'dren' lists 'Drenagem linfática' and not 'Sessão individual'", async () => {
		const { b } = tenant({
			services: [
				serviceRow("Sessão individual"),
				serviceRow("Drenagem linfática"),
			],
		});
		const dialog = await openDialog(b);
		await openPickerWithOptions(dialog, "Serviço");

		typeInto(picker(dialog, "Serviço"), "dren");

		await waitFor(() => {
			expect(options()).toHaveLength(1);
			expect(plain(options()[0]?.textContent)).toContain("Drenagem linfática");
		});
		expect(screen.queryByText(/Sessão individual/)).toBeNull();
	});

	it("AC-0014-120 typing 'zz' shows 'Nenhum serviço encontrado para “zz”.' and lists no service", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);
		await openPickerWithOptions(dialog, "Serviço");

		typeInto(picker(dialog, "Serviço"), "zz");

		expect(
			await screen.findByText("Nenhum serviço encontrado para “zz”."),
		).toBeTruthy();
		expect(options()).toHaveLength(0);
	});

	it("AC-0014-68 with no active service the picker says so and links to /services", async () => {
		const { b } = tenant({ services: [] });
		const dialog = await openDialog(b);

		openPicker(picker(dialog, "Serviço"));

		expect(
			await screen.findByText(
				"Nenhum serviço ativo. Cadastre um serviço para agendar.",
			),
		).toBeTruthy();
		const link = screen.getByRole("link", { name: "Cadastrar serviço" });
		expect(link.getAttribute("href")).toMatch(/\/services$/);
	});

	it("AC-0014-114 while the services load the picker shows 'Carregando serviços…'", async () => {
		const { b } = tenant({ servicesList: "never" });
		const dialog = await openDialog(b);

		openPicker(picker(dialog, "Serviço"));

		expect(await screen.findByText("Carregando serviços…")).toBeTruthy();
	});

	it("AC-0014-115 when loading the services fails the picker says so and offers 'Tentar novamente'", async () => {
		const { b } = tenant({ servicesList: 500 });
		const dialog = await openDialog(b);

		openPicker(picker(dialog, "Serviço"));

		expect(
			await screen.findByText("Não foi possível carregar os serviços."),
		).toBeTruthy();
		expect(await retryButton()).toBeTruthy();
	});

	it("AC-0014-117 'Tentar novamente' in the picker lists the services once loading works, and the error is gone", async () => {
		const { b } = tenant({ servicesList: 500 });
		const dialog = await openDialog(b);
		openPicker(picker(dialog, "Serviço"));
		await screen.findByText("Não foi possível carregar os serviços.");

		b.servicesList = "ok";
		press(await retryButton());

		await waitFor(() =>
			expect(
				options().some((o) =>
					plain(o.textContent).includes("Sessão individual"),
				),
			).toBe(true),
		);
		expect(
			screen.queryByText("Não foi possível carregar os serviços."),
		).toBeNull();
	});
});

describe("start, end and the end filled in from the service (R5, 4.2 steps 4, 5)", () => {
	it("AC-0014-71 with 'Sessão individual' (60 minutes) chosen, Início 10:00 fills Fim with 11:00", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);
		await choose(dialog, "Serviço", "Sessão individual");

		typeInto(field(dialog, "Início"), "10:00");

		await waitFor(() => expect(field(dialog, "Fim").value).toBe("11:00"));
		expect(within(dialog).queryByText("(dia seguinte)")).toBeNull();
	});

	it("AC-0014-72 Início 23:30 fills Fim with 00:30 and shows '(dia seguinte)' next to it", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);
		await choose(dialog, "Serviço", "Sessão individual");

		typeInto(field(dialog, "Início"), "23:30");

		await waitFor(() => expect(field(dialog, "Fim").value).toBe("00:30"));
		expect(within(dialog).getByText("(dia seguinte)")).toBeTruthy();
	});

	it("AC-0014-152 once Fim was changed to 11:30, changing Início to 09:00 leaves Fim at 11:30", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);
		await choose(dialog, "Serviço", "Sessão individual");
		typeInto(field(dialog, "Início"), "10:00");
		await waitFor(() => expect(field(dialog, "Fim").value).toBe("11:00"));
		typeInto(field(dialog, "Fim"), "11:30");

		typeInto(field(dialog, "Início"), "09:00");

		expect(field(dialog, "Fim").value).toBe("11:30");
		await settle(100);
		expect(field(dialog, "Fim").value).toBe("11:30");
	});

	it("AC-0014-153 when Fim was not changed, choosing 'Sessão longa' (180 minutes) fills Fim with 13:00", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);
		await choose(dialog, "Serviço", "Sessão individual");
		typeInto(field(dialog, "Início"), "10:00");
		await waitFor(() => expect(field(dialog, "Fim").value).toBe("11:00"));

		await choose(dialog, "Serviço", "Sessão longa");

		await waitFor(() => expect(field(dialog, "Fim").value).toBe("13:00"));
	});

	it("AC-0014-153 a service chosen after Início fills Fim as well", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);
		typeInto(field(dialog, "Início"), "10:00");
		expect(field(dialog, "Fim").value).toBe("");

		await choose(dialog, "Serviço", "Sessão individual");

		await waitFor(() => expect(field(dialog, "Fim").value).toBe("11:00"));
	});

	it("AC-0014-155 Fim equal to Início shows 'O fim deve ser diferente do início.' under Fim and sends no request", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);
		await fillDialog(dialog, {
			client: "Bia Lima",
			service: "Sessão individual",
			date: "01/12/2026",
			start: "10:00",
		});
		typeInto(field(dialog, "Fim"), "10:00");

		press(submitButton(dialog));

		expect(
			await screen.findByText("O fim deve ser diferente do início."),
		).toBeTruthy();
		expect(createCalls()).toHaveLength(0);
	});

	it("AC-0014-154 Início 23:00 and Fim 01:00 show '(dia seguinte)' and send 2026-12-02 02:00Z to 04:00Z", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);
		await fillDialog(dialog, {
			client: "Bia Lima",
			service: "Sessão individual",
			date: "01/12/2026",
			start: "23:00",
		});
		typeInto(field(dialog, "Fim"), "01:00");

		expect(within(dialog).getByText("(dia seguinte)")).toBeTruthy();
		press(submitButton(dialog));

		await waitFor(() => expect(createCalls()).toHaveLength(1));
		expect(Date.parse(String(bodyOf()?.startsAt))).toBe(
			Date.parse("2026-12-02T02:00:00Z"),
		);
		expect(Date.parse(String(bodyOf()?.endsAt))).toBe(
			Date.parse("2026-12-02T04:00:00Z"),
		);
	});

	it("AC-0014-92 on a device in America/Manaus (UTC-4), 01/12/2026 from 10:00 to 11:00 is sent as 14:00Z to 15:00Z", async () => {
		setBrowserZone("America/Manaus");
		const { b } = tenant();
		const dialog = await openDialog(b);
		await fillDialog(dialog, FILLED);

		press(submitButton(dialog));

		await waitFor(() => expect(createCalls()).toHaveLength(1));
		expect(Date.parse(String(bodyOf()?.startsAt))).toBe(
			Date.parse("2026-12-01T14:00:00Z"),
		);
		expect(Date.parse(String(bodyOf()?.endsAt))).toBe(
			Date.parse("2026-12-01T15:00:00Z"),
		);
	});
});

describe("validation before sending (4.2 step 10)", () => {
	it("AC-0014-73 pressing Agendar with Cliente, Serviço, Início and Fim empty shows each field's message and sends nothing", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);

		press(submitButton(dialog));

		expect(await screen.findByText("Escolha um cliente.")).toBeTruthy();
		expect(screen.getByText("Escolha um serviço.")).toBeTruthy();
		expect(screen.getByText("Informe o início.")).toBeTruthy();
		expect(screen.getByText("Informe o fim.")).toBeTruthy();
		expect(screen.queryByText("Informe a data.")).toBeNull();
		expect(createCalls()).toHaveLength(0);
	});

	it("AC-0014-121 with Data emptied, Agendar shows 'Informe a data.' under Data and sends nothing", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);
		await fillDialog(dialog, FILLED);
		clearDate(dialog);

		press(submitButton(dialog));

		expect(await screen.findByText("Informe a data.")).toBeTruthy();
		expect(createCalls()).toHaveLength(0);
	});
});

describe("the conflict check before sending (R18, 4.2 steps 7, 8)", () => {
	const retorno = (over: Parameters<typeof appt>[0] = {}) =>
		appt({
			service: serviceRow("Consulta de retorno"),
			client: BIA,
			day: "2026-12-01",
			from: "14:30",
			to: "15:00",
			...over,
		});

	it("AC-0014-156 a time that overlaps names the earliest appointment by service and time, never its client, and blocks Agendar", async () => {
		const { b } = tenant({ appointments: [retorno()] });
		const dialog = await openDialog(b, WEEK);
		await blockNamed("14:30 – 15:00, Consulta de retorno, Bia Lima");

		typeDate(dialog, "01/12/2026");
		typeInto(field(dialog, "Início"), "14:00");
		typeInto(field(dialog, "Fim"), "15:00");

		const message = await within(dialog).findAllByText(
			"Horário ocupado: Consulta de retorno, 14:30 – 15:00.",
		);
		expect(message.length).toBeGreaterThan(0);
		for (const el of message) expect(el.textContent).not.toContain("Bia Lima");
		expect(field(dialog, "Início").getAttribute("aria-invalid")).toBe("true");
		expect(field(dialog, "Fim").getAttribute("aria-invalid")).toBe("true");
		expect(disabled(submitButton(dialog))).toBe(true);
		fireEvent.click(submitButton(dialog));
		await settle(100);
		expect(createCalls()).toHaveLength(0);
	});

	it("AC-0014-156 with two overlapping appointments the earliest-starting one is named", async () => {
		const { b } = tenant({
			appointments: [
				retorno({ from: "14:30", to: "15:00" }),
				appt({ service: serviceRow("Avaliação"), from: "15:00", to: "16:00" }),
			],
		});
		const dialog = await openDialog(b, WEEK);
		await blockNamed("14:30 – 15:00, Consulta de retorno, Bia Lima");

		typeDate(dialog, "01/12/2026");
		typeInto(field(dialog, "Início"), "14:00");
		typeInto(field(dialog, "Fim"), "16:00");

		expect(
			await within(dialog).findAllByText(
				"Horário ocupado: Consulta de retorno, 14:30 – 15:00.",
			),
		).not.toHaveLength(0);
	});

	it("AC-0014-157 changing Fim to 14:30 removes the message and enables Agendar", async () => {
		const { b } = tenant({ appointments: [retorno()] });
		const dialog = await openDialog(b, WEEK);
		await blockNamed("14:30 – 15:00, Consulta de retorno, Bia Lima");
		typeDate(dialog, "01/12/2026");
		typeInto(field(dialog, "Início"), "14:00");
		typeInto(field(dialog, "Fim"), "15:00");
		await within(dialog).findAllByText(
			"Horário ocupado: Consulta de retorno, 14:30 – 15:00.",
		);

		typeInto(field(dialog, "Fim"), "14:30");

		await waitFor(() =>
			expect(within(dialog).queryByText(/^Horário ocupado:/)).toBeNull(),
		);
		expect(disabled(submitButton(dialog))).toBe(false);
		expect(field(dialog, "Fim").getAttribute("aria-invalid")).not.toBe("true");
	});

	it("AC-0014-158 for a date outside the shown week the appointments of that date are loaded and the conflict is shown", async () => {
		const { b } = tenant({
			appointments: [
				retorno({ day: "2026-12-20", from: "09:00", to: "10:00" }),
			],
		});
		const dialog = await openDialog(b, WEEK);

		typeDate(dialog, "20/12/2026");
		typeInto(field(dialog, "Início"), "09:30");
		typeInto(field(dialog, "Fim"), "10:30");

		expect(
			await within(dialog).findAllByText(
				"Horário ocupado: Consulta de retorno, 09:00 – 10:00.",
			),
		).not.toHaveLength(0);
		expect(
			listedRangeCovering(
				"2026-12-20T09:30:00-03:00",
				"2026-12-20T10:30:00-03:00",
			),
		).toBe(true);
	});

	it("AC-0014-173 an end after midnight also loads the next day and names its appointment at 00:00 – 00:30", async () => {
		const { b } = tenant({
			appointments: [
				retorno({ day: "2026-12-02", from: "00:00", to: "00:30" }),
			],
		});
		const dialog = await openDialog(b, DAY);

		typeDate(dialog, "01/12/2026");
		typeInto(field(dialog, "Início"), "23:00");
		typeInto(field(dialog, "Fim"), "01:00");

		expect(
			await within(dialog).findAllByText(
				"Horário ocupado: Consulta de retorno, 00:00 – 00:30.",
			),
		).not.toHaveLength(0);
		expect(
			listedRangeCovering(
				"2026-12-02T00:00:00-03:00",
				"2026-12-02T00:30:00-03:00",
			),
		).toBe(true);
		expect(disabled(submitButton(dialog))).toBe(true);
		fireEvent.click(submitButton(dialog));
		await settle(100);
		expect(createCalls()).toHaveLength(0);
	});

	it("AC-0014-159 a valid time shows a 'Novo agendamento' block with the range in the grid, not a link and out of the tab order", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b, DAY);

		typeDate(dialog, "01/12/2026");
		typeInto(field(dialog, "Início"), "13:00");
		typeInto(field(dialog, "Fim"), "14:00");

		const preview = await screen.findByTestId("agenda-preview");
		expect(plain(preview.textContent)).toContain("Novo agendamento");
		expect(plain(preview.textContent)).toContain("13:00 – 14:00");
		expect(column("2026-12-01").contains(preview)).toBe(true);
		expect(preview.closest("a")).toBeNull();
		expect(preview.tabIndex).toBeLessThan(0);
		expect(
			preview.querySelectorAll(
				'a, button, input, select, textarea, [tabindex]:not([tabindex="-1"])',
			),
		).toHaveLength(0);
	});

	it("AC-0014-159 no preview shows while the time is not valid", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b, DAY);

		typeInto(field(dialog, "Início"), "13:00");

		await settle(100);
		expect(screen.queryByTestId("agenda-preview")).toBeNull();
	});
});

describe("sending (4.2 steps 10 to 14)", () => {
	it("AC-0014-74 while the answer has not arrived Agendar is disabled and reads 'Agendando…'", async () => {
		const { b } = tenant({ onCreate: () => never() });
		const dialog = await openDialog(b);
		await fillDialog(dialog, FILLED);

		press(submitButton(dialog));

		const sending = await within(dialog).findByRole("button", {
			name: "Agendando…",
		});
		expect(disabled(sending)).toBe(true);
	});

	it("AC-0014-135 pressing Agendar sends the create request and opens no other dialog", async () => {
		const { b } = tenant({ onCreate: () => never() });
		const dialog = await openDialog(b);
		await fillDialog(dialog, FILLED);

		press(submitButton(dialog));

		await waitFor(() => expect(createCalls()).toHaveLength(1));
		expect(screen.queryAllByRole("dialog")).toHaveLength(1);
		expect(screen.queryAllByRole("dialog")[0]).toBe(dialog);
		expect(screen.queryByRole("alertdialog")).toBeNull();
	});

	it("AC-0014-160 the request carries the client, the service, the instants and the notes as typed", async () => {
		const { b, bia, sessao } = tenant();
		const dialog = await openDialog(b);
		await fillDialog(dialog, { ...FILLED, notes: "Trazer exames anteriores." });

		press(submitButton(dialog));

		await waitFor(() => expect(createCalls()).toHaveLength(1));
		expect(bodyOf()).toMatchObject({
			clientId: bia.id,
			serviceId: sessao.id,
			notes: "Trazer exames anteriores.",
		});
		expect(Date.parse(String(bodyOf()?.startsAt))).toBe(
			Date.parse("2026-12-01T10:00:00-03:00"),
		);
		expect(Date.parse(String(bodyOf()?.endsAt))).toBe(
			Date.parse("2026-12-01T11:00:00-03:00"),
		);
	});

	it("AC-0014-161 with Observações empty the request carries no notes", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);
		await fillDialog(dialog, FILLED);

		press(submitButton(dialog));

		await waitFor(() => expect(createCalls()).toHaveLength(1));
		expect(bodyOf()).toBeDefined();
		expect(bodyOf()?.notes).toBeUndefined();
	});

	it("AC-0014-162 Observações takes at most 2000 characters", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);
		const notes = field(dialog, "Observações");

		expect(notes.maxLength).toBe(2000);
		typeInto(notes, "x".repeat(2000));
		expect(notes.value).toHaveLength(2000);
	});

	it("AC-0014-75 on 201 the dialog closes, the week of the new appointment shows with the toast 'Agendamento criado' and the new block", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b, "view=week&date=2026-11-27");
		await heading("22 – 28 de novembro de 2026");
		await fillDialog(dialog, FILLED);

		press(submitButton(dialog));

		expect(await toast("Agendamento criado")).toBeTruthy();
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(await heading("29 de nov. – 5 de dez. de 2026")).toBeTruthy();
		const block = await blockNamed(
			"10:00 – 11:00, Sessão individual, Bia Lima",
		);
		expect(column("2026-12-01").contains(block)).toBe(true);
		expect(address().get("view")).toBe("week");
	});

	it("AC-0014-76 a 409 appointment.conflict with an appointment now in the way names it under Início and Fim and keeps every field", async () => {
		const { b } = tenant({
			onCreate: (_, backendNow) => {
				backendNow.appointments.push(
					appt({
						service: serviceRow("Avaliação"),
						from: "10:30",
						to: "11:30",
					}),
				);
				return {
					status: 409,
					body: { error: "appointment.conflict", field: "startsAt" },
				};
			},
		});
		const dialog = await openDialog(b);
		await fillDialog(dialog, { ...FILLED, notes: "Primeira vez" });
		const before = fieldValues(dialog);

		press(submitButton(dialog));

		expect(
			await within(dialog).findAllByText(
				"Horário ocupado: Avaliação, 10:30 – 11:30.",
			),
		).not.toHaveLength(0);
		expect(field(dialog, "Início").getAttribute("aria-invalid")).toBe("true");
		expect(field(dialog, "Fim").getAttribute("aria-invalid")).toBe("true");
		expect(fieldValues(dialog)).toEqual(before);
	});

	it("AC-0014-172 a 409 appointment.conflict with nothing overlapping after the reload shows the generic message under Início and keeps every field", async () => {
		const { b } = tenant({
			onCreate: () => ({
				status: 409,
				body: { error: "appointment.conflict", field: "startsAt" },
			}),
		});
		const dialog = await openDialog(b);
		await fillDialog(dialog, {
			...FILLED,
			start: "14:00",
			end: "15:00",
			notes: "Retorno",
		});
		const before = fieldValues(dialog);

		press(submitButton(dialog));

		expect(
			await screen.findByText(
				"Este horário já está ocupado por outro agendamento.",
			),
		).toBeTruthy();
		expect(within(dialog).queryByText(/^Horário ocupado:/)).toBeNull();
		expect(fieldValues(dialog)).toEqual(before);
	});

	it("AC-0014-77 a 409 client.inactive shows the message under Cliente, clears it, and the reloaded picker no longer lists the client", async () => {
		const { b, bia } = tenant({
			onCreate: (_, backendNow) => {
				const found = backendNow.clients.find((c) => c.id === bia.id);
				if (found) found.status = "inactive";
				return {
					status: 409,
					body: { error: "client.inactive", field: "clientId" },
				};
			},
		});
		const dialog = await openDialog(b);
		await fillDialog(dialog, FILLED);

		press(submitButton(dialog));

		expect(
			await screen.findByText("Este cliente está inativo. Escolha outro."),
		).toBeTruthy();
		await waitFor(() => expect(picker(dialog, "Cliente").value).toBe(""));
		openPicker(picker(dialog, "Cliente"));
		await waitFor(() =>
			expect(optionTexts().some((t) => t.includes("Ana Prado"))).toBe(true),
		);
		expect(optionTexts().some((t) => t.includes("Bia Lima"))).toBe(false);
		// the rest of the form is kept
		expect(field(dialog, "Início").value).toBe("10:00");
		expect(picker(dialog, "Serviço").value).toBe("Sessão individual");
	});

	it("AC-0014-111 a 409 service.inactive shows the message under Serviço, clears it, and the reloaded picker no longer lists the service", async () => {
		const { b, sessao } = tenant({
			onCreate: (_, backendNow) => {
				const found = backendNow.services.find((s) => s.id === sessao.id);
				if (found) found.status = "inactive";
				return {
					status: 409,
					body: { error: "service.inactive", field: "serviceId" },
				};
			},
		});
		const dialog = await openDialog(b);
		await fillDialog(dialog, FILLED);

		press(submitButton(dialog));

		expect(
			await screen.findByText("Este serviço está arquivado. Escolha outro."),
		).toBeTruthy();
		await waitFor(() => expect(picker(dialog, "Serviço").value).toBe(""));
		openPicker(picker(dialog, "Serviço"));
		await waitFor(() =>
			expect(optionTexts().some((t) => t.includes("Sessão longa"))).toBe(true),
		);
		expect(optionTexts().some((t) => t.includes("Sessão individual"))).toBe(
			false,
		);
		expect(picker(dialog, "Cliente").value).toBe("Bia Lima");
	});

	it("AC-0014-112 a 404 client.not-found shows 'Cliente não encontrado.' under Cliente, clears it, and the reloaded picker no longer lists the client", async () => {
		const { b, bia } = tenant({
			onCreate: (_, backendNow) => {
				backendNow.clients = backendNow.clients.filter((c) => c.id !== bia.id);
				return {
					status: 404,
					body: { error: "client.not-found", field: "clientId" },
				};
			},
		});
		const dialog = await openDialog(b);
		await fillDialog(dialog, FILLED);

		press(submitButton(dialog));

		expect(await screen.findByText("Cliente não encontrado.")).toBeTruthy();
		await waitFor(() => expect(picker(dialog, "Cliente").value).toBe(""));
		openPicker(picker(dialog, "Cliente"));
		await waitFor(() =>
			expect(optionTexts().some((t) => t.includes("Ana Prado"))).toBe(true),
		);
		expect(optionTexts().some((t) => t.includes("Bia Lima"))).toBe(false);
	});

	it("AC-0014-113 a 404 service.not-found shows 'Serviço não encontrado.' under Serviço, clears it, and the reloaded picker no longer lists the service", async () => {
		const { b, sessao } = tenant({
			onCreate: (_, backendNow) => {
				backendNow.services = backendNow.services.filter(
					(s) => s.id !== sessao.id,
				);
				return {
					status: 404,
					body: { error: "service.not-found", field: "serviceId" },
				};
			},
		});
		const dialog = await openDialog(b);
		await fillDialog(dialog, FILLED);

		press(submitButton(dialog));

		expect(await screen.findByText("Serviço não encontrado.")).toBeTruthy();
		await waitFor(() => expect(picker(dialog, "Serviço").value).toBe(""));
		openPicker(picker(dialog, "Serviço"));
		await waitFor(() =>
			expect(optionTexts().some((t) => t.includes("Sessão longa"))).toBe(true),
		);
		expect(optionTexts().some((t) => t.includes("Sessão individual"))).toBe(
			false,
		);
	});

	it("AC-0014-78 any other failure shows the toast 'Não foi possível criar o agendamento.' and keeps every field", async () => {
		const { b } = tenant({
			onCreate: () => ({ status: 500, body: { error: "unexpected" } }),
		});
		const dialog = await openDialog(b);
		await fillDialog(dialog, { ...FILLED, notes: "Trazer exames anteriores." });
		const before = fieldValues(dialog);

		press(submitButton(dialog));

		expect(await toast("Não foi possível criar o agendamento.")).toBeTruthy();
		expect(screen.getByRole("dialog", { name: "Novo agendamento" })).toBe(
			dialog,
		);
		expect(fieldValues(dialog)).toEqual(before);
		expect(disabled(submitButton(dialog))).toBe(false);
	});
});

describe("closing without saving (4.2 step 15)", () => {
	it("AC-0014-79 Voltar closes the dialog, leaves the agenda and its address as they were, and sends no create request", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);
		await fillDialog(dialog, { client: "Bia Lima", start: "10:00" });

		press(within(dialog).getByRole("button", { name: "Voltar" }));

		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(address().toString()).toBe(DAY);
		expect(
			await screen.findByText("Nenhum agendamento neste dia"),
		).toBeTruthy();
		expect(createCalls()).toHaveLength(0);
	});

	it("AC-0014-79 the close button Fechar closes it the same way", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);

		press(within(dialog).getByRole("button", { name: "Fechar Esc" }));

		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(address().toString()).toBe(DAY);
		expect(createCalls()).toHaveLength(0);
	});

	it("AC-0014-163 Escape closes a partly filled-in dialog and no create request was sent", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);
		await fillDialog(dialog, { client: "Bia Lima", start: "10:00" });

		pressEscape(dialog);

		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(createCalls()).toHaveLength(0);
		expect(address().toString()).toBe(DAY);
	});
});

// SPEC-0020: the appointment dialog on the shared frame. It is nonmodal (R5):
// the agenda behind it stays available and a press outside does not close it.
describe("SPEC-0020 the appointment dialog on the shared frame", () => {
	const gone = () =>
		waitFor(() =>
			expect(screen.queryByRole("dialog", { hidden: true })).toBeNull(),
		);

	/** A mouse press: focuses what it lands on, as a browser does. */
	function mousePress(target: HTMLElement) {
		fireEvent.pointerDown(target, { pointerType: "mouse", button: 0 });
		fireEvent.mouseDown(target, { button: 0 });
		target.focus();
		fireEvent.click(target, { detail: 1, button: 0 });
	}

	it("AC-0020-06 the agenda's heading and appointments stay available behind the dialog", async () => {
		const { b } = tenant({
			appointments: [appt({ from: "10:00", to: "11:00" })],
		});
		serveAgenda(b);
		renderAgenda({ search: DAY });
		await blockNamed("10:00 – 11:00, Sessão individual, Bia Lima");

		await openNewDialog();

		// findByRole and getByRole skip what is hidden from assistive technology
		expect(await heading("terça-feira, 1 de dezembro de 2026")).toBeTruthy();
		expect(
			await blockNamed("10:00 – 11:00, Sessão individual, Bia Lima"),
		).toBeTruthy();
	});

	it("AC-0020-07 a press outside keeps the dialog and its values", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);
		await fillDialog(dialog, {
			client: "Bia Lima",
			start: "10:00",
			notes: "Trazer exames",
		});
		const before = fieldValues(dialog);

		pressOutside();
		press(await heading("terça-feira, 1 de dezembro de 2026"));
		press(document.body);
		await settle(400);

		expect(screen.getByRole("dialog", { name: "Novo agendamento" })).toBe(
			dialog,
		);
		expect(fieldValues(dialog)).toEqual(before);
		expect(before.client).toBe("Bia Lima");
		expect(before.notes).toBe("Trazer exames");
	});

	it("AC-0020-10 uses the shared frame at its width", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);

		// the shared frame: the blanket backdrop on a wide screen too, and its close control
		expect(document.querySelector(".bg-blanket")).toBeTruthy();
		// 384 px; the stories measure what each width renders to
		expect(dialog.className).toContain("min(24rem,");
		expect(
			within(dialog).getByRole("button", { name: "Fechar Esc" }),
		).toBeTruthy();
	});

	it("AC-0020-29 Escape closes it", async () => {
		const { b } = tenant();
		await openDialog(b);

		pressEscape();

		await gone();
	});

	it("AC-0020-32 Voltar returns focus to Novo agendamento", async () => {
		const { b } = tenant();
		serveAgenda(b);
		renderAgenda({ search: DAY });
		const opener = await newButton();
		mousePress(opener);
		const dialog = await newDialog();

		press(within(dialog).getByRole("button", { name: "Voltar" }));

		await waitFor(() => expect(document.activeElement).toBe(opener));
	});

	it("AC-0020-44 Escape with the client list open closes only the list", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);
		await fillDialog(dialog, { start: "10:00", notes: "Trazer exames" });
		await openPickerWithOptions(dialog, "Cliente");
		expect(options()).toHaveLength(2);

		pressEscape(picker(dialog, "Cliente"));

		await waitFor(() => expect(options()).toHaveLength(0));
		await settle(400);
		expect(screen.getByRole("dialog", { name: "Novo agendamento" })).toBe(
			dialog,
		);
		expect(field(dialog, "Início").value).toBe("10:00");
		expect(field(dialog, "Observações").value).toBe("Trazer exames");
	});

	it("reopened from another slot while leaving, it shows that slot's time and empty fields, and its preview stays", async () => {
		const { b } = tenant();
		serveAgenda(b);
		renderAgenda({ search: DAY });
		mousePress(
			await screen.findByRole("button", { name: "Novo agendamento às 14:30" }),
		);
		const first = await newDialog();
		await fillDialog(first, {
			client: "Bia Lima",
			end: "15:30",
			notes: "Trazer exames",
		});
		await screen.findByTestId("agenda-preview");

		press(within(first).getByRole("button", { name: "Voltar" }));
		// the old dialog may still be leaving; the slot works at once
		mousePress(
			await screen.findByRole("button", { name: "Novo agendamento às 09:00" }),
		);

		const second = await waitFor(() => {
			const found = screen
				.getAllByRole("dialog", { name: "Novo agendamento" })
				.find((d) => field(d, "Início").value === "09:00");
			if (!found) throw new Error("the dialog for 09:00 is not open");
			return found;
		});
		expect(fieldValues(second)).toEqual({
			client: "",
			service: "",
			date: "01/12/2026",
			start: "09:00",
			end: "",
			notes: "",
		});
		typeInto(field(second, "Fim"), "10:00");
		// the one that left must not clear the new one's preview when it is removed
		await settle(500);
		const preview = await screen.findByTestId("agenda-preview");
		expect(plain(preview.textContent)).toContain("09:00 – 10:00");
	});
});

// ------------------------------------------------------------------ SPEC-0023 D

describe("SPEC-0023 the date picker in the dialog", () => {
	// §10 preamble: today is 2026-12-16 (the file's default clock is 2026-11-27)
	beforeEach(() => setClock("2026-12-16T12:00:00-03:00"));

	const retorno = (over: Parameters<typeof appt>[0] = {}) =>
		appt({
			service: serviceRow("Consulta de retorno"),
			client: BIA,
			day: "2026-12-20",
			from: "09:00",
			to: "10:00",
			...over,
		});
	const noPreview = () =>
		expect(screen.queryByTestId("agenda-preview")).toBeNull();
	const START_END = { start: "10:00", end: "11:00" };
	const FULL = {
		client: "Bia Lima",
		service: "Sessão individual",
		...START_END,
	};

	it("AC-0023-03 in en-US the date is typed month first: 12012026 reads 12/01/2026 and the preview is on 2026-12-01", async () => {
		const { b } = tenant();
		serveAgenda(b);
		renderAgenda({ locale: "en-US", search: DAY });
		press(await screen.findByRole("button", { name: "New appointment" }));
		const dialog = await screen.findByRole("dialog", {
			name: "New appointment",
		});
		clearDate(dialog);
		expect(dateText(dialog)).toBe("mm/dd/yyyy");

		typeDate(dialog, "12012026");
		typeInto(within(dialog).getByLabelText(/^Start\b/), "13:00");
		typeInto(within(dialog).getByLabelText(/^End\b/), "14:00");

		expect(dateText(dialog)).toBe("12/01/2026");
		const preview = await screen.findByTestId("agenda-preview");
		expect(column("2026-12-01").contains(preview)).toBe(true);
	});

	it("AC-0023-14 a day chosen in the calendar shows the conflict of that day", async () => {
		const { b } = tenant({ appointments: [retorno()] });
		const dialog = await openDialog(b, WEEK);
		typeInto(field(dialog, "Início"), "09:30");
		typeInto(field(dialog, "Fim"), "10:30");

		typeDate(dialog, "01122026");
		await openCalendar(dialog);
		chooseDay("domingo, 20 de dezembro de 2026");

		expect(dateText(dialog)).toBe("20/12/2026");
		expect(
			await within(dialog).findAllByText(
				"Horário ocupado: Consulta de retorno, 09:00 – 10:00.",
			),
		).not.toHaveLength(0);
	});

	it("AC-0023-15 with Data empty, Agendar shows 'Informe a data.' under Data and sends no request", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);
		await fillDialog(dialog, FULL);
		clearDate(dialog);

		press(submitButton(dialog));

		expect(await within(dialog).findByText("Informe a data.")).toBeTruthy();
		expect(createCalls()).toHaveLength(0);
	});

	it("AC-0023-16 with only the day and the month, Agendar shows 'Data ou início inválido.' under Data and sends no request", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);
		await fillDialog(dialog, FULL);
		clearDate(dialog);
		typeDate(dialog, "0112");
		expect(dateText(dialog)).toBe("01/12/aaaa");

		press(submitButton(dialog));

		expect(
			await within(dialog).findByText("Data ou início inválido."),
		).toBeTruthy();
		expect(createCalls()).toHaveLength(0);
	});

	it("AC-0023-17 31/02/2026 becomes 28/02/2026 on leaving the field, and the preview is on 2026-02-28", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b, "view=week&date=2026-02-25");
		await fillDialog(dialog, START_END);

		typeDate(dialog, "31022026");

		expect(dateText(dialog)).toBe("28/02/2026");
		const preview = await screen.findByTestId("agenda-preview");
		expect(column("2026-02-28").contains(preview)).toBe(true);
	});

	it("AC-0023-18 on a device in America/Manaus, 01/12/2026 chosen in the calendar from 10:00 to 11:00 is sent as 14:00Z", async () => {
		setBrowserZone("America/Manaus");
		const { b } = tenant();
		const dialog = await openDialog(b);
		await fillDialog(dialog, FULL);
		clearDate(dialog);
		await openCalendar(dialog);
		chooseDay("terça-feira, 1 de dezembro de 2026");
		expect(dateText(dialog)).toBe("01/12/2026");

		press(submitButton(dialog));

		await waitFor(() => expect(createCalls()).toHaveLength(1));
		expect(Date.parse(String(bodyOf()?.startsAt))).toBe(
			Date.parse("2026-12-01T14:00:00Z"),
		);
	});

	it("AC-0023-19 a past date chosen in the calendar is created: the toast 'Agendamento criado' shows", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);
		await fillDialog(dialog, FULL);
		clearDate(dialog);
		await openCalendar(dialog);
		chooseDay("terça-feira, 1 de dezembro de 2026");

		press(submitButton(dialog));

		expect(await toast("Agendamento criado")).toBeTruthy();
	});

	it("AC-0023-20 while the request runs, the parts of Data and its calendar button cannot be used", async () => {
		const { b } = tenant({ onCreate: () => never() });
		const dialog = await openDialog(b);
		await fillDialog(dialog, FULL);

		press(submitButton(dialog));

		await within(dialog).findByRole("button", { name: "Agendando…" });
		expect(dateParts(dialog)).toHaveLength(3);
		for (const part of dateParts(dialog)) expect(disabled(part)).toBe(true);
		expect(disabled(calendarButton(dialog))).toBe(true);
	});

	it("AC-0023-24 choosing a date in the calendar removes 'Informe a data.'", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);
		await fillDialog(dialog, FULL);
		clearDate(dialog);
		press(submitButton(dialog));
		await within(dialog).findByText("Informe a data.");

		await openCalendar(dialog);
		chooseDay("terça-feira, 1 de dezembro de 2026");

		await waitFor(() =>
			expect(within(dialog).queryByText("Informe a data.")).toBeNull(),
		);
	});

	it("AC-0023-25 the first digit typed removes 'Informe a data.' and no other message shows under Data", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);
		await fillDialog(dialog, FULL);
		clearDate(dialog);
		press(submitButton(dialog));
		await within(dialog).findByText("Informe a data.");

		typeDate(dialog, "1", { leave: false });

		await waitFor(() =>
			expect(within(dialog).queryByText("Informe a data.")).toBeNull(),
		);
		expect(within(dialog).queryByText("Data ou início inválido.")).toBeNull();
	});

	it("AC-0023-26 typing the missing year removes 'Data ou início inválido.'", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);
		await fillDialog(dialog, FULL);
		clearDate(dialog);
		typeDate(dialog, "0112");
		press(submitButton(dialog));
		await within(dialog).findByText("Data ou início inválido.");

		act(() => dateParts(dialog)[2]?.focus());
		typeDigits("2026");

		await waitFor(() =>
			expect(within(dialog).queryByText("Data ou início inválido.")).toBeNull(),
		);
	});

	it("AC-0023-27 with a three-digit year there is no preview and no conflict, and Agendar shows 'Data ou início inválido.' and sends nothing", async () => {
		const { b } = tenant({
			appointments: [
				retorno({ day: "2026-12-01", from: "10:00", to: "11:00" }),
			],
		});
		const dialog = await openDialog(b);
		await fillDialog(dialog, { ...FULL, service: "Sessão individual" });
		await within(dialog).findAllByText(/^Horário ocupado:/);
		await screen.findByTestId("agenda-preview");

		act(() => dateParts(dialog)[2]?.focus());
		typeDigits("202");
		expect(dateText(dialog)).toBe("01/12/202");

		await waitFor(() => noPreview());
		expect(within(dialog).queryByText(/^Horário ocupado:/)).toBeNull();
		press(submitButton(dialog));
		expect(
			await within(dialog).findByText("Data ou início inválido."),
		).toBeTruthy();
		expect(createCalls()).toHaveLength(0);
	});

	it("AC-0023-28 erasing the day with Backspace shows 'dd' and removes the preview and the conflict message", async () => {
		const { b } = tenant({
			appointments: [
				retorno({ day: "2026-12-01", from: "14:30", to: "15:00" }),
			],
		});
		const dialog = await openDialog(b);
		await fillDialog(dialog, { start: "14:00", end: "15:00" });
		await within(dialog).findAllByText(/^Horário ocupado:/);
		await screen.findByTestId("agenda-preview");

		act(() => dateParts(dialog)[0]?.focus());
		// a two-digit part takes two presses to empty
		fireEvent.keyDown(document.activeElement as Element, { key: "Backspace" });
		fireEvent.keyDown(document.activeElement as Element, { key: "Backspace" });

		expect(dateText(dialog)).toBe("dd/12/2026");
		await waitFor(() => noPreview());
		expect(within(dialog).queryByText(/^Horário ocupado:/)).toBeNull();
	});

	it("AC-0023-37 Agendar with 31/02/2026 typed sends one request, for 2026-02-28", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);
		await fillDialog(dialog, FULL);
		typeDate(dialog, "31022026", { leave: false });

		// a browser moves focus to the button as it is pressed; press() does not
		act(() => submitButton(dialog).focus());
		press(submitButton(dialog));

		await waitFor(() => expect(createCalls()).toHaveLength(1));
		await settle(100);
		expect(createCalls()).toHaveLength(1);
		expect(Date.parse(String(bodyOf()?.startsAt))).toBe(
			Date.parse("2026-02-28T13:00:00Z"),
		);
	});

	it("AC-0023-37 Enter in Data with 31/02/2026 typed sends one request, for 2026-02-28", async () => {
		const { b } = tenant();
		const dialog = await openDialog(b);
		await fillDialog(dialog, FULL);
		typeDate(dialog, "31022026", { leave: false });

		act(() => dateParts(dialog)[0]?.focus());
		fireEvent.keyDown(document.activeElement as Element, { key: "Enter" });

		await waitFor(() => expect(createCalls()).toHaveLength(1));
		await settle(100);
		expect(createCalls()).toHaveLength(1);
		expect(Date.parse(String(bodyOf()?.startsAt))).toBe(
			Date.parse("2026-02-28T13:00:00Z"),
		);
	});

	it("AC-0023-39 with 31/02/2026 typed and the field not left, there is no preview and no conflict check", async () => {
		const { b } = tenant({
			appointments: [
				retorno({ day: "2026-02-28", from: "10:00", to: "11:00" }),
			],
		});
		const dialog = await openDialog(b, "view=week&date=2026-02-25");
		await fillDialog(dialog, START_END);
		await screen.findByTestId("agenda-preview");

		typeDate(dialog, "31022026", { leave: false });

		expect(dateText(dialog)).toBe("31/02/2026");
		await waitFor(() => noPreview());
		await settle(100);
		expect(within(dialog).queryByText(/^Horário ocupado:/)).toBeNull();
	});
});
