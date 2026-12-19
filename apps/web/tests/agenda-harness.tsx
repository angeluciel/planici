// Shared test harness for the SPEC-0014 web tests (agenda-view, agenda-dialog,
// agenda-popover). The BFF transport is faked at the axios adapter and global
// fetch (forms-harness); the page runs with the real API clients, real
// components, the real Query client factory and the real messages.
//
// ============================ INTENDED CONTRACT ============================
// What the tests expect the implementation to look like. Where the spec leaves a
// detail open, this is the choice the tests make; change the code to match, or
// raise it with the owner, not the other way round.
//
// Modules
//   apps/web/src/app/[lang]/(private)/orgs/[tenant]/agenda/page.tsx
//       renders <AgendaPage /> (named export, no props) from
//   apps/web/src/app/[lang]/(private)/orgs/[tenant]/agenda/_components/agenda-page.tsx
//   apps/web/src/lib/agenda/{period,headings,time-format,instants}.ts
//       the exported functions are listed at the top of agenda-dates.test.ts
//   apps/web/src/lib/api/appointments.ts: list / get / create on
//       createSessionClient("/api/appointments") (BFF routes: bff-appointments-routes.test.ts)
//   The pickers call the existing GET /api/clients and GET /api/services with
//   status=active, and q (2+ characters) and after (cursor) as those lists define.
//
// Address and environment
//   AgendaPage takes no props. It reads `view` (day|week), `date` (YYYY-MM-DD)
//   and `appointment` (id) from useSearchParams() of next/navigation, and the
//   tenant and lang from useParams(). It writes the address with the router of
//   @/i18n/navigation or next/navigation (push or replace, a string or
//   { pathname, query }), or with window.history.pushState/replaceState: this
//   harness follows all of them, so `address()` is what the browser's address
//   would hold. Wide or narrow is the layout of useLayout()
//   (window.matchMedia("(min-width: 768px)")).
//   The device time zone is the runtime's (TZ=America/Sao_Paulo, vitest.config.mts):
//   no timeZone prop is given to NextIntlClientProvider here.
//
// DOM the tests rely on (roles and names first; test ids only where a role cannot say it)
//   page heading          h1 "Agenda" (may be sr-only)
//   period heading        role heading, name starts with the §8 text
//   header controls       buttons "Hoje", "Dia anterior"/"Próximo dia" (day) or
//                         "Semana anterior"/"Próxima semana" (week), radios "Dia" and
//                         "Semana" (wide only), one button named exactly "Novo agendamento"
//                         (the header button on wide, the floating one on narrow)
//   column                data-testid="agenda-column-YYYY-MM-DD" holds that day's header,
//                         blocks, half-hour buttons and, today, the now line. Its header
//                         carries aria-current="date" when it is today.
//   scroll container      data-testid="agenda-scroll": on opening, its scrollTop is set
//                         (by assignment or element.scrollTo) in proportion to the hour at
//                         the top (08:00, or the earliest appointment's hour when earlier)
//   appointment block     role link, name "<start> – <end>, <service>, <client>"; placed with
//                         inline style `top` and `height` (px or %); the links are in
//                         start-time order in the DOM; short ones may cut the visible text
//   half-hour             role button, name "Novo agendamento às HH:mm" (24-hour; only for
//                         half-hours no appointment overlaps)
//   now line              an element labelled (aria-label) "Agora, 10:12", text "10:12",
//                         inside today's column only
//   placeholders          data-testid="agenda-placeholder" while loading
//   loading               text "Carregando agenda…" inside role status (or aria-live)
//   state cards           texts of §8; "Tentar novamente" is a button
//   week strip (narrow)   data-testid="agenda-strip" with one button per day, Sunday to
//                         Saturday; its text holds the day number; the shown day has
//                         aria-current="date"; a day with appointments has ", com
//                         agendamentos" at the end of its accessible name
//   day count (narrow)    text "3 agendamentos" / "1 agendamento" next to the heading
//   preview block         data-testid="agenda-preview", text "Novo agendamento" and the
//                         time range, inside the grid; not a link, no focusable content
//   dialog                role dialog named "Novo agendamento"; buttons "Agendar"
//                         ("Agendando…" while sending), "Voltar", "Fechar"; Cliente and
//                         Serviço are role combobox named "Cliente"/"Serviço" (+ " *"),
//                         their options role option (text: name, then e-mail / duration and
//                         price); Início, Fim and Observações are text inputs labelled so
//                         (+ " *"), times typed as HH:mm (24-hour in pt-BR); inline errors are
//                         plain text; a field with an error has aria-invalid="true";
//                         Observações has maxLength 2000
//   Data (SPEC-0023)      a date picker, not a text input. Its label is "Data *" ("Date *" in
//                         en-US). It is a role group of three role spinbutton parts (day,
//                         month, year; month first in en-US), named "dia, Data *", "mês, ..."
//                         and "ano, ...", with aria-hidden slashes between them. A part's text
//                         is its value or its placeholder, so the group's text content is the
//                         whole date shown ("01/12/2026", "dd/mm/aaaa", "dd/02/2026"). Parts
//                         take digits through the native `beforeinput` event, not `change`:
//                         typeDate() focuses the first part and sends one insertText per digit.
//                         The 31/02 to 28/02 correction runs when focus leaves the field:
//                         leaveDate(). The Data field has aria-invalid="true" on each part
//                         when it has an error, and its message in role alert. Beside the
//                         parts, a button named "Escolher data no calendário" opens a calendar
//                         (a popover outside the dialog's DOM): a role grid whose days are role
//                         button inside role gridcell, named "quarta-feira, 16 de dezembro de
//                         2026", with "Hoje, " before today and " selecionado" after the chosen
//                         day; "Mês anterior" and "Próximo mês" buttons. Inputs of the dialog
//                         other than Data are found with field(); Data with dateText(),
//                         typeDate(), clearDate(), leaveDate() and chooseDay().
//   popover               role dialog named after the service ("Sessão individual"), with a
//                         "Fechar" button; outside press goes to the backdrop
//                         (role presentation) or the body
// ===========================================================================

import { getMessages } from "@planici/i18n";
import {
	AppointmentCreateRequestSchema,
	type AppointmentListItem,
	type AppointmentResponse,
	type ClientSummary,
	type ServiceSummary,
} from "@planici/schemas";
import { QueryClientProvider } from "@tanstack/react-query";
import {
	act,
	cleanup,
	fireEvent,
	type RenderResult,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import {
	type ComponentType,
	createElement,
	type ReactNode,
	useMemo,
	useSyncExternalStore,
} from "react";
import { beforeAll, expect, vi } from "vitest";
import { AgendaPage } from "@/app/[lang]/(private)/orgs/[tenant]/agenda/_components/agenda-page";
import { ToastProvider } from "@/components/ui/feedback/toast";
import { createQueryClient } from "@/lib/query/query-provider";
import { clientRow } from "./clients-harness";
import { calls, on, type Reply, routeState, TENANT } from "./forms-harness";
import { press, serviceRow } from "./services-harness";

export {
	clientRow,
	isDisabled,
	restoreBrowserZone,
	restoreClientsScreen,
	setBrowserZone,
	settle,
} from "./clients-harness";
export {
	calls,
	callsTo,
	never,
	on,
	resetApi,
	stubFetch,
	TENANT,
} from "./forms-harness";
export { serviceRow } from "./services-harness";
export { press };

// ------------------------------------------------------------------ clock

/** The clock the spec's tests assume: 2026-11-27 12:00 in America/Sao_Paulo (§10 preamble). */
export const DEFAULT_NOW = "2026-11-27T12:00:00-03:00";

/** Fakes only Date, so waitFor and the debounces keep real timers. */
export function setClock(now: string = DEFAULT_NOW) {
	vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) });
}

export function restoreClock() {
	vi.useRealTimers();
}

// ----------------------------------------------------------------- screen

import { restoreClientsScreen, setClientsScreen } from "./clients-harness";

export const setScreen = setClientsScreen;
export const restoreScreen = restoreClientsScreen;

// ---------------------------------------------------------------- address
// A stateful stand-in for the address bar: router.push/replace and
// history.pushState/replaceState change it and re-render useSearchParams().

const addressState = {
	search: "",
	listeners: new Set<() => void>(),
	writes: [] as string[],
};

function emitAddress() {
	for (const listener of [...addressState.listeners]) listener();
}

function searchOf(href: unknown): string | null {
	if (typeof href === "string")
		return new URL(href, "http://agenda.test").search.slice(1);
	if (href instanceof URL) return href.search.slice(1);
	if (href && typeof href === "object") {
		const { query, search } = href as {
			query?: Record<string, string | undefined>;
			search?: string;
		};
		if (query) {
			const params = new URLSearchParams();
			for (const [key, value] of Object.entries(query)) {
				if (value !== undefined) params.set(key, value);
			}
			return params.toString();
		}
		if (typeof search === "string") return search.replace(/^\?/, "");
	}
	return null;
}

function writeAddress(how: string, href: unknown) {
	const next = searchOf(href);
	if (next === null) return;
	addressState.writes.push(`${how} ${next}`);
	if (next === addressState.search) return;
	addressState.search = next;
	emitAddress();
}

/** The query string of the address now, as the browser would hold it. */
export function address(): URLSearchParams {
	return new URLSearchParams(addressState.search);
}

/** Every write to the address, in order: "push view=day&date=...". */
export function addressWrites(): string[] {
	return [...addressState.writes];
}

export function setAddress(search: string) {
	addressState.search = search.replace(/^\?/, "");
	addressState.writes = [];
	emitAddress();
}

const agendaRouter = {
	push: (href: unknown) => writeAddress("push", href),
	replace: (href: unknown) => writeAddress("replace", href),
	back: () => undefined,
	forward: () => undefined,
	refresh: () => undefined,
	prefetch: () => undefined,
};

function useAddressSearchParams(): URLSearchParams {
	const search = useSyncExternalStore(
		(listener) => {
			addressState.listeners.add(listener);
			return () => addressState.listeners.delete(listener);
		},
		() => addressState.search,
		() => addressState.search,
	);
	return useMemo(() => new URLSearchParams(search), [search]);
}

let historyPatched: {
	push: History["pushState"];
	replace: History["replaceState"];
} | null = null;

function patchHistory() {
	if (historyPatched) return;
	historyPatched = {
		push: window.history.pushState,
		replace: window.history.replaceState,
	};
	const { push, replace } = historyPatched;
	window.history.pushState = function pushState(data, unused, url) {
		push.call(window.history, data, unused, url);
		if (url != null) writeAddress("history.push", url);
	};
	window.history.replaceState = function replaceState(data, unused, url) {
		replace.call(window.history, data, unused, url);
		if (url != null) writeAddress("history.replace", url);
	};
}

function unpatchHistory() {
	if (!historyPatched) return;
	window.history.pushState = historyPatched.push;
	window.history.replaceState = historyPatched.replace;
	historyPatched = null;
}

function hrefOf(href: unknown): string {
	if (typeof href === "string") return href;
	if (href && typeof href === "object" && "pathname" in href) {
		const search = searchOf(href);
		return `${String((href as { pathname: unknown }).pathname)}${search ? `?${search}` : ""}`;
	}
	return "";
}

/**
 * The factory for vi.mock("@/i18n/navigation"). Its Link is an anchor that, as
 * Next's does, follows a same-page href (the agenda's own path or a bare
 * "?query") through the router when pressed, and never lets jsdom navigate.
 */
export function agendaI18nNavigation(): Record<string, unknown> {
	return {
		Link: ({
			href,
			children,
			onClick,
			...rest
		}: {
			href: unknown;
			children?: ReactNode;
			onClick?: (event: MouseEvent) => void;
		} & Record<string, unknown>) =>
			createElement(
				"a",
				{
					...rest,
					href: hrefOf(href),
					onClick: (event: MouseEvent) => {
						onClick?.(event);
						if (event.defaultPrevented) return;
						event.preventDefault();
						const { pathname } = new URL(hrefOf(href), "http://agenda.test");
						if (pathname === "/" || pathname.endsWith("/agenda")) {
							writeAddress("push", href);
						}
					},
				},
				children,
			),
		useRouter: () => agendaRouter,
		usePathname: () => routeState.pathname,
		redirect: vi.fn(),
		getPathname: vi.fn(),
	};
}

/** The factory for vi.mock("next/navigation"). */
export function agendaNextNavigation(): Record<string, unknown> {
	return {
		useRouter: () => agendaRouter,
		usePathname: () => routeState.pathname,
		useParams: () => routeState.params,
		useSearchParams: useAddressSearchParams,
		notFound: () => {
			throw new Error("NEXT_NOT_FOUND");
		},
		redirect: vi.fn(),
	};
}

// -------------------------------------------------------------- polyfills
// jsdom has no layout: scrolling an element is a scrollTop assignment.

function installPolyfills() {
	const proto = Element.prototype as unknown as Record<string, unknown>;
	if (typeof proto.scrollTo !== "function") {
		proto.scrollTo = function scrollTo(
			this: Element,
			optionsOrX?: ScrollToOptions | number,
			y?: number,
		) {
			const top = typeof optionsOrX === "object" ? optionsOrX?.top : y;
			if (typeof top === "number") this.scrollTop = top;
		};
	}
	if (typeof proto.scrollIntoView !== "function") {
		proto.scrollIntoView = () => undefined;
	}
	if (typeof globalThis.ResizeObserver === "undefined") {
		class NoopResizeObserver {
			observe() {
				return undefined;
			}
			unobserve() {
				return undefined;
			}
			disconnect() {
				return undefined;
			}
		}
		vi.stubGlobal("ResizeObserver", NoopResizeObserver);
	}
	for (const method of [
		"setPointerCapture",
		"releasePointerCapture",
	] as const) {
		if (!(method in Element.prototype)) {
			Object.defineProperty(Element.prototype, method, {
				configurable: true,
				value: () => undefined,
			});
		}
	}
}

// -------------------------------------------------------------- rendering

// SPEC-0011: the Agenda reads the account's time format from the profile store
// (AC-0011-96). The provider is mounted around the page whenever it exists, and
// the profile it loads comes from GET /api/auth/me, served here. Asking for a
// `timeFormat` before the provider exists is an error of the test run, not a
// silent default.
// Loaded in a beforeAll, not at import: the profile module imports the mocked
// navigation modules, whose factories import this harness (a cycle while it evaluates).
const profileModules = import.meta.glob(
	"../src/lib/profile/index.ts",
) as Record<string, () => Promise<Record<string, unknown>>>;
let ProfileProvider: ComponentType<{ children: ReactNode }> | undefined;
beforeAll(async () => {
	const load = Object.values(profileModules)[0];
	ProfileProvider = (await load?.())?.ProfileProvider as
		| ComponentType<{ children: ReactNode }>
		| undefined;
});

function agendaProfile(timeFormat: "auto" | "24h" | "12h") {
	return {
		id: "6f1c1e0e-3f5e-4a53-9a7c-0d6f7a1b2c3d",
		email: "ana@example.com",
		name: "Ana",
		surname: "Souza",
		slug: "ana-souza",
		displayName: "Ana Souza",
		avatarUrl: null,
		emailVerified: true,
		hasPassword: true,
		createdAt: "2026-12-16T11:00:00.000Z",
		preferences: { language: null, theme: "system", timeFormat },
		phone: null,
		createdCountry: null,
	};
}

export type AgendaOptions = {
	locale?: "pt-BR" | "en-US";
	/** The account's time format (SPEC-0011 R15). Default: "auto". */
	timeFormat?: "auto" | "24h" | "12h";
	/** The query string of /agenda, e.g. "view=day&date=2026-12-01". Default: keep the address as it is. */
	search?: string;
};

/** Points the route at /agenda of "studio-ana" and installs the address bar. */
export function openRoute({ locale = "pt-BR", search }: AgendaOptions = {}) {
	installPolyfills();
	patchHistory();
	routeState.params = { lang: locale, tenant: TENANT };
	routeState.pathname = `/orgs/${TENANT}/agenda`;
	routeState.search = "";
	if (search !== undefined) setAddress(search);
}

/**
 * Renders the agenda page inside the app's Query client factory (no test-only
 * defaults), the real messages of `locale` and the toast provider. Call again,
 * without `search`, after cleanup() to "reload" on the same address.
 */
export function renderAgenda(options: AgendaOptions = {}): RenderResult {
	openRoute(options);
	const locale = options.locale ?? "pt-BR";
	if (options.timeFormat !== undefined && !ProfileProvider) {
		throw new Error(
			"ProfileProvider is not exported by src/lib/profile/index.ts yet (SPEC-0011 AC-0011-96)",
		);
	}
	if (ProfileProvider) {
		const profile = agendaProfile(options.timeFormat ?? "auto");
		on("GET", "/api/auth/me", { status: 200, body: profile });
	}
	const page = <AgendaPage />;
	return render(
		<QueryClientProvider client={createQueryClient()}>
			<NextIntlClientProvider
				locale={locale}
				messages={getMessages(locale)}
				onError={() => undefined}
			>
				<ToastProvider>
					{ProfileProvider ? <ProfileProvider>{page}</ProfileProvider> : page}
				</ToastProvider>
			</NextIntlClientProvider>
		</QueryClientProvider>,
	);
}

/** Call in afterEach: the address, the clock and the history back to normal. */
export function resetAgenda() {
	cleanup();
	unpatchHistory();
	addressState.search = "";
	addressState.writes = [];
	addressState.listeners.clear();
	restoreClock();
	vi.unstubAllGlobals();
}

// --------------------------------------------------------------- fixtures

/** Plain text: every kind of space (the narrow no-break space before "PM" included) as one plain space. */
export const plain = (text: string | null | undefined) =>
	(text ?? "").replace(/\s+/g, " ").trim();

/** Device-zone time on a day (America/Sao_Paulo, UTC-3, as the spec's tests assume) as a UTC instant. */
export const instant = (day: string, time: string) =>
	new Date(`${day}T${time}:00-03:00`).toISOString();

let apptSeq = 0;
export const nextApptId = () =>
	`5d0c3c0e-7a1b-4c52-9d2e-${String(++apptSeq).padStart(12, "0")}`;

// the tenant's usual people and service (§10 preamble)
export const BIA = clientRow("Bia Lima", { email: "bia@example.com" });
export const ANA_PRADO = clientRow("Ana Prado", {
	email: "ana.prado@example.com",
});
export const DAVI = clientRow("Davi Melo", { status: "inactive" });
export const SESSAO = serviceRow("Sessão individual", {
	durationMinutes: 60,
	priceCents: 15000,
});

export type ApptInput = {
	id?: string;
	/** Local calendar day of the start, "2026-12-01". */
	day?: string;
	/** Local start and end, "10:00" and "11:00". */
	from?: string;
	to?: string;
	/** UTC instants, instead of day/from/to. */
	startsAt?: string;
	endsAt?: string;
	client?: Pick<ClientSummary, "id" | "name" | "status">;
	service?: Pick<ServiceSummary, "id" | "name" | "status"> & {
		durationMinutes?: number;
	};
	notes?: string | null;
	status?: string;
};

/** An appointment as `GET /api/appointments/:id` returns it. */
export function appt(input: ApptInput = {}): AppointmentResponse {
	const day = input.day ?? "2026-12-01";
	const client = input.client ?? BIA;
	const service = input.service ?? SESSAO;
	return {
		id: input.id ?? nextApptId(),
		client: { id: client.id, name: client.name, status: client.status },
		service: {
			id: service.id,
			name: service.name,
			durationMinutes: service.durationMinutes ?? 60,
			status: service.status,
		},
		startsAt: input.startsAt ?? instant(day, input.from ?? "10:00"),
		endsAt: input.endsAt ?? instant(day, input.to ?? "11:00"),
		status: input.status ?? "scheduled",
		notes: input.notes ?? null,
		createdAt: "2026-11-20T15:00:00.000Z",
		updatedAt: "2026-11-20T15:00:00.000Z",
	};
}

/** The list's view of an appointment: no notes (R17). */
export function listed(a: AppointmentResponse): AppointmentListItem {
	const { notes: _notes, ...item } = a;
	return item;
}

// ----------------------------------------------------------- fake backend

export type Backend = {
	/** Mutable: a create adds to it. */
	appointments: AppointmentResponse[];
	clients: ClientSummary[];
	services: ServiceSummary[];
	/** GET /api/appointments: answers, never answers, or fails with this status. */
	list: "ok" | "never" | number;
	/** The request for this cursor (e.g. "c50") fails with 500. */
	failCursor?: string;
	/** Appointments per list page; the fake caps `limit` at it. */
	pageSize: number;
	/** GET /api/appointments/:id: answers, never answers, or fails with this status. */
	read: "ok" | "never" | number;
	/** GET /api/clients and /api/services: answers, never answers, or fails with this status. */
	clientsList: "ok" | "never" | number;
	servicesList: "ok" | "never" | number;
	/** Scripts a create: return a reply, or undefined to let the fake validate and store it. */
	onCreate?: (
		body: Record<string, unknown>,
		backend: Backend,
	) => Reply | Promise<Reply> | undefined;
};

export function backend(over: Partial<Backend> = {}): Backend {
	return {
		appointments: [],
		clients: [BIA, ANA_PRADO, DAVI].map((c) => ({ ...c })),
		services: [{ ...SESSAO }],
		list: "ok",
		pageSize: 50,
		read: "ok",
		clientsList: "ok",
		servicesList: "ok",
		...over,
	};
}

const fold = (text: string) =>
	text.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("pt-BR");

function failure(status: number): Reply {
	return { status, body: { error: "unexpected" } };
}

function overlaps(
	a: { startsAt: string; endsAt: string },
	from: number,
	to: number,
) {
	return Date.parse(a.startsAt) < to && Date.parse(a.endsAt) > from;
}

/**
 * Serves the BFF routes the agenda uses from `b`: the appointments list
 * (range overlap, sorted by start then id, cursors "c50", "c100"), read and
 * create (validated with the real contract schema, then the real rules: tenant
 * client/service must be active, no overlap), and the active clients and
 * services that feed the pickers (status, q, after).
 */
export function serveAgenda(b: Backend) {
	on("GET", "/api/appointments", (call) => {
		if (b.list === "never") return new Promise<Reply>(() => undefined);
		if (typeof b.list === "number") return failure(b.list);
		const after = call.query.get("after");
		if (after !== null && after === b.failCursor) return failure(500);
		const from = Date.parse(call.query.get("from") ?? "");
		const to = Date.parse(call.query.get("to") ?? "");
		if (Number.isNaN(from) || Number.isNaN(to)) {
			return {
				status: 422,
				body: { error: "appointmentFrom.invalid", field: "from" },
			};
		}
		const rows = b.appointments
			.filter((a) => overlaps(a, from, to))
			.sort(
				(x, y) =>
					Date.parse(x.startsAt) - Date.parse(y.startsAt) ||
					x.id.localeCompare(y.id),
			);
		const start = after === null ? 0 : Number(after.slice(1));
		const limit = Math.min(
			Number(call.query.get("limit") ?? b.pageSize),
			b.pageSize,
		);
		const end = Math.min(start + limit, rows.length);
		return {
			status: 200,
			body: {
				appointments: rows.slice(start, end).map(listed),
				nextCursor: end < rows.length ? `c${end}` : null,
			},
		};
	});

	on("POST", "/api/appointments", (call) => {
		const body = (call.body ?? {}) as Record<string, unknown>;
		const scripted = b.onCreate?.(body, b);
		if (scripted) return scripted;
		const parsed = AppointmentCreateRequestSchema.safeParse(body);
		if (!parsed.success) {
			const issue = parsed.error.issues[0];
			return {
				status: 422,
				body: { error: issue?.message, field: String(issue?.path[0]) },
			};
		}
		const req = parsed.data;
		const client = b.clients.find((c) => c.id === req.clientId);
		if (!client)
			return {
				status: 404,
				body: { error: "client.not-found", field: "clientId" },
			};
		if (client.status !== "active")
			return {
				status: 409,
				body: { error: "client.inactive", field: "clientId" },
			};
		const service = b.services.find((s) => s.id === req.serviceId);
		if (!service)
			return {
				status: 404,
				body: { error: "service.not-found", field: "serviceId" },
			};
		if (service.status !== "active")
			return {
				status: 409,
				body: { error: "service.inactive", field: "serviceId" },
			};
		const from = Date.parse(req.startsAt);
		const to = Date.parse(req.endsAt);
		if (b.appointments.some((a) => overlaps(a, from, to)))
			return {
				status: 409,
				body: { error: "appointment.conflict", field: "startsAt" },
			};
		const created = appt({
			client,
			service,
			startsAt: new Date(from).toISOString(),
			endsAt: new Date(to).toISOString(),
			notes: req.notes ?? null,
		});
		b.appointments.push(created);
		return { status: 201, body: created };
	});

	for (const a of b.appointments) serveRead(b, a.id);

	on("GET", "/api/clients", (call) => {
		if (b.clientsList === "never") return new Promise<Reply>(() => undefined);
		if (typeof b.clientsList === "number") return failure(b.clientsList);
		const status = call.query.get("status") ?? "active";
		const q = call.query.get("q");
		const rows = b.clients
			.filter((c) => status === "all" || c.status === status)
			.filter(
				(c) =>
					!q ||
					fold(`${c.name} ${c.email ?? ""} ${c.phone ?? ""}`).includes(fold(q)),
			)
			.sort((x, y) => fold(x.name).localeCompare(fold(y.name)));
		const after = call.query.get("after");
		const start = after === null ? 0 : Number(after.slice(1));
		const end = Math.min(start + 50, rows.length);
		return {
			status: 200,
			body: {
				clients: rows.slice(start, end),
				nextCursor: end < rows.length ? `c${end}` : null,
				total: rows.length,
			},
		};
	});

	on("GET", "/api/services", (call) => {
		if (b.servicesList === "never") return new Promise<Reply>(() => undefined);
		if (typeof b.servicesList === "number") return failure(b.servicesList);
		const status = call.query.get("status") ?? "active";
		const q = call.query.get("q");
		const rows = b.services
			.filter((s) => status === "all" || s.status === status)
			.filter((s) => !q || fold(s.name).includes(fold(q)))
			.sort((x, y) => fold(x.name).localeCompare(fold(y.name)));
		const after = call.query.get("after");
		const start = after === null ? 0 : Number(after.slice(1));
		const end = Math.min(start + 50, rows.length);
		return {
			status: 200,
			body: {
				services: rows.slice(start, end),
				nextCursor: end < rows.length ? `c${end}` : null,
				total: rows.length,
			},
		};
	});
}

/** Serves `GET /api/appointments/:id` for one appointment of the backend (404 once it is gone or if unknown). */
export function serveRead(b: Backend, id: string) {
	on("GET", `/api/appointments/${id}`, () => {
		if (b.read === "never") return new Promise<Reply>(() => undefined);
		if (typeof b.read === "number") return failure(b.read);
		const found = b.appointments.find((a) => a.id === id);
		return found
			? { status: 200, body: found }
			: { status: 404, body: { error: "appointment.not-found" } };
	});
}

/** An id the backend does not know, answered 404 appointment.not-found (another tenant's looks the same). */
export function serveUnknownRead(id: string) {
	on("GET", `/api/appointments/${id}`, {
		status: 404,
		body: { error: "appointment.not-found" },
	});
}

/** The `GET /api/appointments` requests so far. */
export const listCalls = () =>
	calls.filter((c) => c.method === "GET" && c.path === "/api/appointments");

/** The create requests (`POST /api/appointments`) so far. */
export const createCalls = () =>
	calls.filter((c) => c.method === "POST" && c.path === "/api/appointments");

/** True when some list request asked for a range that holds [from, to) in full. */
export function listedRangeCovering(from: string, to: string): boolean {
	return listCalls().some(
		(c) =>
			Date.parse(c.query.get("from") ?? "") <= Date.parse(from) &&
			Date.parse(c.query.get("to") ?? "") >= Date.parse(to),
	);
}

// ------------------------------------------------------------ DOM helpers

export const heading = (text: string) =>
	screen.findByRole("heading", {
		name: (name) => plain(name).startsWith(text),
	});

const BLOCK_NAME = /^\d{1,2}:\d{2}.* – \d{1,2}:\d{2}.*, .+, .+$/;

/** The appointment blocks (links), in document order. */
export const blocks = () =>
	screen.queryAllByRole("link", {
		name: (name) => BLOCK_NAME.test(plain(name)),
	});

export const blockNamed = (name: string) =>
	screen.findByRole("link", { name: (n) => plain(n) === name });

export const column = (date: string) =>
	screen.getByTestId(`agenda-column-${date}`);

export const columns = () =>
	screen.queryAllByTestId(/^agenda-column-\d{4}-\d{2}-\d{2}$/);

export const scrollOf = () => screen.getByTestId("agenda-scroll");

export const retryButton = () =>
	screen.findByRole("button", { name: "Tentar novamente" });

/** The half-hour buttons, "Novo agendamento às HH:mm". */
export const slots = () =>
	screen.queryAllByRole("button", { name: /^Novo agendamento às / });

export const slotTimes = () =>
	slots().map((el) =>
		plain(el.getAttribute("aria-label") ?? el.textContent).slice(-5),
	);

export const newButton = () =>
	screen.findByRole("button", { name: "Novo agendamento" });

export async function openNewDialog() {
	press(await newButton());
	return newDialog();
}

export const newDialog = () =>
	screen.findByRole("dialog", { name: "Novo agendamento" });

const labelPattern = (label: string) => new RegExp(`^${label}\\b`);

/** A dialog input by its label ("Início", "Fim", "Observações"). Data is not one: see dateText() and typeDate(). */
export const field = (dialog: HTMLElement, label: string) =>
	within(dialog).getByLabelText(labelPattern(label)) as HTMLInputElement;

// An open picker may hide its own name from assistive technology while its list is
// up, so the empty field is also found by its placeholder.
export function picker(
	dialog: HTMLElement,
	label: "Cliente" | "Serviço",
): HTMLInputElement {
	const named = within(dialog).queryByRole("combobox", {
		name: labelPattern(label),
	});
	if (named) return named as HTMLInputElement;
	return within(dialog).getByPlaceholderText(
		label === "Cliente" ? "Buscar cliente" : "Escolher serviço",
	) as HTMLInputElement;
}

export function typeInto(el: Element, value: string) {
	fireEvent.change(el, { target: { value } });
}

// ---------------------------------------------------------------- Data (SPEC-0023)
// The date picker's parts listen to native `beforeinput`, not `change` (verified
// with react-aria-components in jsdom): each digit is an insertText on the focused
// part, and focus moves on by itself when no further digit fits.

/** The three parts of Data, in the order the page's language shows them. */
export const dateParts = (dialog: HTMLElement) =>
	within(dialog).getAllByRole("spinbutton");

/** The text of Data as shown: "01/12/2026", "dd/mm/aaaa", "dd/02/2026". Marks that only direct the text are dropped. */
export function dateText(dialog: HTMLElement): string {
	const group = dateParts(dialog)[0]?.closest('[role="group"]');
	if (!group) throw new Error("Data has no parts");
	return (group.textContent ?? "").replace(/[\u200e\u200f\u2066-\u2069]/g, "");
}

/** Sends the digits of `text` to the part that has focus; anything else in `text` (slashes) is skipped. */
export function typeDigits(text: string) {
	for (const data of text.replace(/\D/g, "")) {
		const target = document.activeElement as HTMLElement;
		act(() => {
			target.dispatchEvent(
				new InputEvent("beforeinput", {
					data,
					inputType: "insertText",
					bubbles: true,
					cancelable: true,
				}),
			);
		});
	}
}

/**
 * Moves focus out of Data, to Observações, so the correction of a date that does
 * not exist (R3) runs.
 */
export function leaveDate(dialog: HTMLElement) {
	const notes = dialog.querySelector("textarea");
	if (!notes) throw new Error("the dialog has no Observações");
	act(() => notes.focus());
}

/** Erases every part of Data with Backspace (a two-digit part takes two presses, a year four), staying in the field. */
function eraseDate(dialog: HTMLElement) {
	for (const part of dateParts(dialog)) {
		act(() => part.focus());
		for (let press = 0; press < 4; press += 1) {
			fireEvent.keyDown(document.activeElement ?? part, { key: "Backspace" });
		}
	}
}

/**
 * Types a date into Data as a person does: erase it (a part that is full limits
 * what the next digits may be), focus the first part, then the digits of `text`
 * ("01/12/2026"; in en-US the order shown, "12/01/2026"). It then leaves the
 * field, unless `leave` is false.
 */
export function typeDate(
	dialog: HTMLElement,
	text: string,
	{ leave = true }: { leave?: boolean } = {},
) {
	eraseDate(dialog);
	act(() => dateParts(dialog)[0]?.focus());
	typeDigits(text);
	if (leave) leaveDate(dialog);
}

/** Erases Data, then leaves it. */
export function clearDate(dialog: HTMLElement) {
	eraseDate(dialog);
	leaveDate(dialog);
}

/** The button that opens the calendar of Data. */
export const calendarButton = (dialog: HTMLElement) =>
	within(dialog).getByRole("button", { name: "Escolher data no calendário" });

/** Opens the calendar with its button and returns it (it opens outside the dialog's DOM). */
export async function openCalendar(dialog: HTMLElement) {
	fireEvent.click(calendarButton(dialog));
	return screen.findByRole("grid");
}

/** Chooses a day of the open calendar by its whole name ("domingo, 20 de dezembro de 2026"). */
export function chooseDay(name: string | RegExp) {
	const day = within(screen.getByRole("grid")).getByRole("button", { name });
	fireEvent.click(day);
}

/** Opens a picker the way a person does: focus, press, and ArrowDown if it did not open. */
export function openPicker(box: HTMLElement) {
	fireEvent.focus(box);
	press(box);
	if (box.getAttribute("aria-expanded") !== "true") {
		fireEvent.keyDown(box, { key: "ArrowDown", code: "ArrowDown" });
	}
}

export const options = () => screen.queryAllByRole("option");

export const optionTexts = () => options().map((o) => plain(o.textContent));

/** Opens a picker and waits for its options to list. */
export async function openPickerWithOptions(
	dialog: HTMLElement,
	label: "Cliente" | "Serviço",
) {
	openPicker(picker(dialog, label));
	await screen.findAllByRole("option");
}

export async function choose(
	dialog: HTMLElement,
	label: "Cliente" | "Serviço",
	text: string,
) {
	const box = picker(dialog, label);
	openPicker(box);
	// a person picks by typing (2+ characters search by name) and choosing the option
	typeInto(box, text);
	const option = await waitFor(() => {
		const found = options().find((o) => plain(o.textContent).includes(text));
		if (!found) throw new Error(`no option "${text}" in the ${label} picker`);
		return found;
	});
	press(option);
	await waitFor(() => expect(picker(dialog, label).value).toBe(text));
}

export type DialogValues = {
	client?: string;
	service?: string;
	date?: string;
	start?: string;
	end?: string;
	notes?: string;
};

/**
 * Fills the dialog in the order a person does (client, service, date, start,
 * then end, so the end is filled in from the service until the person types
 * one), pressing nothing.
 */
export async function fillDialog(dialog: HTMLElement, values: DialogValues) {
	if (values.client) await choose(dialog, "Cliente", values.client);
	if (values.service) await choose(dialog, "Serviço", values.service);
	if (values.date !== undefined) typeDate(dialog, values.date);
	if (values.start !== undefined)
		typeInto(field(dialog, "Início"), values.start);
	if (values.end !== undefined) typeInto(field(dialog, "Fim"), values.end);
	if (values.notes !== undefined)
		typeInto(field(dialog, "Observações"), values.notes);
}

export const submitButton = (dialog: HTMLElement) =>
	within(dialog).getByRole("button", { name: /^Agendar$|^Agendando…$/ });

/** True when the button is disabled by attribute or by aria. */
export const disabled = (el: Element) =>
	(el as HTMLButtonElement).disabled ||
	el.getAttribute("aria-disabled") === "true";

/** The popover of an appointment: the dialog that is not the new-appointment dialog. */
export async function popover() {
	return waitFor(() => {
		const found = openPopovers()[0];
		if (!found) throw new Error("no popover is open");
		return found;
	});
}

/** The open dialogs that are not the new-appointment dialog (it has an "Agendar" button). */
export const openPopovers = () =>
	screen
		.queryAllByRole("dialog")
		.filter(
			(d) =>
				!within(d).queryByRole("button", { name: /^Agendar$|^Agendando…$/ }),
		);

/** A press on the page outside the popover: its backdrop, or the body when there is none. */
export function pressOutside() {
	const backdrop = Array.from(
		document.querySelectorAll<HTMLElement>('[role="presentation"]'),
	).find((el) => el.isConnected);
	press(backdrop ?? document.body);
}

export function pressEscape(
	target: Element = document.activeElement ?? document.body,
) {
	fireEvent.keyDown(target, { key: "Escape", code: "Escape" });
	fireEvent.keyUp(target, { key: "Escape", code: "Escape" });
}

/** 60 half-hour appointments over the week of 2026-11-29, 8 or 9 a day, none overlapping. */
export function weekOf60(): AppointmentResponse[] {
	const days = [
		"2026-11-29",
		"2026-11-30",
		"2026-12-01",
		"2026-12-02",
		"2026-12-03",
		"2026-12-04",
		"2026-12-05",
	];
	return Array.from({ length: 60 }, (_, i) => {
		const hour = 8 + Math.floor(i / 7);
		const pad = (n: number) => String(n).padStart(2, "0");
		return appt({
			day: days[i % 7],
			from: `${pad(hour)}:00`,
			to: `${pad(hour)}:30`,
		});
	});
}
