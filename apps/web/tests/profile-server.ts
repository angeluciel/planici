// The fake server, fixtures, DOM and clock helpers of the SPEC-0011 web tests.
// Imports no component of the app, so a test of a page that already exists (the
// sign-in form) can use it before the profile pages do. Contract: see
// profile-harness.tsx.

import {
	type Preferences,
	type Profile,
	UpdatePhoneSchema,
	UpdatePreferencesSchema,
	UpdateProfileSchema,
} from "@planici/schemas";
import {
	act,
	fireEvent,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import { expect, vi } from "vitest";
import { on, router } from "./forms-harness";
import { anaTenants, LIST, SELECT, SIGN_OUT, studioAna } from "./shell-harness";

export {
	calls,
	callsTo,
	i18nNavigationMock,
	navigatedTo,
	never,
	nextNavigationMock,
	on,
	type Reply,
	resetApi,
	router,
	routeState,
	stubFetch,
	tValidation,
} from "./forms-harness";
export {
	ANA_ID,
	accountTrigger,
	before,
	NARROW,
	networkDown,
	orgLink,
	press,
	resetShell,
	setDeviceTheme,
	studioAna,
	unexpected,
	WIDE,
	wentToSignInFor,
} from "./shell-harness";

export type Locale = "pt-BR" | "en-US";

// ---------------------------------------------------------------- fixtures

/** Ana, an active account with a password, no phone, nothing chosen (spec §10 fixtures). */
export const ANA: Profile = {
	id: "6f1c1e0e-3f5e-4a53-9a7c-0d6f7a1b2c3d",
	email: "ana@example.com",
	name: "Ana",
	surname: "Souza",
	slug: "ana-souza",
	displayName: "Ana Souza",
	avatarUrl: null,
	emailVerified: true,
	hasPassword: true,
	// 2026-12-16 08:00 in Brasília
	createdAt: "2026-12-16T11:00:00.000Z",
	preferences: { language: null, theme: "system", timeFormat: "auto" },
	phone: null,
	createdCountry: "BR",
};

/** Carla signs in only with Google. */
export const CARLA: Profile = {
	...ANA,
	id: "b1d2c3e4-0000-4000-8000-000000000002",
	email: "carla@example.com",
	name: "Carla",
	surname: "Dias",
	slug: "carla-dias",
	displayName: "Carla Dias",
	hasPassword: false,
};

export function profileOf(
	over: Partial<Omit<Profile, "preferences">> & {
		preferences?: Partial<Preferences>;
	} = {},
): Profile {
	const { preferences, ...rest } = over;
	return {
		...ANA,
		...rest,
		preferences: { ...ANA.preferences, ...preferences },
	};
}

// ------------------------------------------------------------ fake server

export type Backend = {
	profile: Profile;
	/** Apelidos used by other accounts. */
	takenSlugs: string[];
	/** The code the "e-mail" holds; any other code is wrong. */
	code: string;
	/** Wrong codes entered so far (the 5th answers 429). */
	wrongCodes: number;
	/** Organization the user opened last; null: none. */
	activeTenant: typeof studioAna | null;
};

export function backend(over: Partial<Backend> = {}): Backend {
	return {
		profile: { ...ANA, preferences: { ...ANA.preferences } },
		takenSlugs: ["bruno"],
		code: "482913",
		wrongCodes: 0,
		activeTenant: studioAna,
		...over,
	};
}

const displayNameOf = (name: string, surname: string) => `${name} ${surname}`;

/**
 * Serves the profile routes of the BFF from `b` (validated with the real shared
 * schemas, so a request the contract refuses answers the way the BFF does),
 * the active organization, the organization list and the sign-out. Call after
 * `resetApi()` and before the page mounts; tests script single routes with `on`
 * afterwards (the latest registration wins).
 */
export function serveProfile(b: Backend) {
	on("GET", "/api/auth/me", () => ({ status: 200, body: b.profile }));
	on("PATCH", "/api/auth/me", (call) => {
		const parsed = UpdateProfileSchema.safeParse(call.body);
		if (!parsed.success) {
			const issue = parsed.error.issues[0];
			return {
				status: 400,
				body: { error: issue?.message, field: issue?.path[0] },
			};
		}
		if (
			parsed.data.slug !== b.profile.slug &&
			b.takenSlugs.includes(parsed.data.slug)
		) {
			return { status: 409, body: { error: "slug.taken", field: "slug" } };
		}
		b.profile = {
			...b.profile,
			...parsed.data,
			displayName: displayNameOf(parsed.data.name, parsed.data.surname),
		};
		return { status: 200, body: b.profile };
	});
	on("PATCH", "/api/auth/me/preferences", (call) => {
		const parsed = UpdatePreferencesSchema.safeParse(call.body);
		if (!parsed.success) {
			return {
				status: 400,
				body: { error: parsed.error.issues[0]?.message },
			};
		}
		b.profile = {
			...b.profile,
			preferences: { ...b.profile.preferences, ...parsed.data },
		};
		return { status: 200, body: b.profile };
	});
	on("PATCH", "/api/auth/me/phone", (call) => {
		const parsed = UpdatePhoneSchema.safeParse(call.body);
		if (!parsed.success) {
			return {
				status: 400,
				body: { error: "phone.invalid", field: "phone" },
			};
		}
		b.profile = { ...b.profile, phone: parsed.data.phone };
		return { status: 200, body: b.profile };
	});
	on("POST", "/api/auth/me/email/code", () => ({ status: 202 }));
	on("POST", "/api/auth/me/email", (call) => {
		const { email, code } = (call.body ?? {}) as {
			email?: string;
			code?: string;
		};
		if (code !== b.code) {
			b.wrongCodes += 1;
			if (b.wrongCodes >= 5) {
				return {
					status: 429,
					body: { error: "code.attempts", field: "code" },
				};
			}
			return {
				status: 400,
				body: {
					error: "code.invalid",
					field: "code",
					remainingAttempts: 5 - b.wrongCodes,
				},
			};
		}
		b.profile = { ...b.profile, email: email ?? b.profile.email };
		return { status: 200, body: b.profile };
	});
	on("POST", "/api/auth/refresh", {
		status: 401,
		body: { error: "session.expired" },
	});
	on("GET", "/api/tenants/active", () =>
		b.activeTenant
			? { status: 200, body: b.activeTenant }
			: { status: 404, body: { error: "tenant.required" } },
	);
	on(...LIST, () => ({
		status: 200,
		body: { tenants: b.activeTenant ? anaTenants() : [] },
	}));
	on(...SELECT, () =>
		b.activeTenant
			? { status: 200, body: b.activeTenant }
			: { status: 404, body: { error: "tenant.not-found" } },
	);
	on(...SIGN_OUT, { status: 204 });
}

// -------------------------------------------------------------- DOM helpers

/** The element whose whole text is `text` and that has no child holding the same text. */
export function hasText(text: string): boolean {
	const norm = (value: string | null) =>
		(value ?? "").replace(/\s+/g, " ").trim();
	return [...document.body.querySelectorAll("*")].some(
		(el) =>
			norm(el.textContent) === text &&
			![...el.children].some((child) => norm(child.textContent) === text),
	);
}

export const findText = (text: string) =>
	waitFor(() => {
		if (!hasText(text)) throw new Error(`text not found: ${text}`);
	});

/** The row of the list named `title` that carries `label`. */
export function rowOf(label: string, title = "Dados pessoais"): HTMLElement {
	const list = screen.getByRole("list", { name: title, hidden: true });
	const row = within(list)
		.getAllByRole("listitem", { hidden: true })
		.find((item) => within(item).queryByText(label));
	if (!row) throw new Error(`no row "${label}" in "${title}"`);
	return row;
}

export const rowText = (label: string, title?: string) =>
	(rowOf(label, title).textContent ?? "").replace(/\s+/g, " ").trim();

/** Waits for the profile to load: the heading of the list is on screen with values. */
export const findProfile = (title = "Dados pessoais") =>
	screen.findByRole("list", { name: title, hidden: true });

export function openRow(label: string) {
	const button = within(rowOf(label)).getByRole("button", { hidden: true });
	fireEvent.click(button);
}

export const dialogNamed = (name: string) =>
	screen.findByRole("dialog", { name });

export const changeField = (label: string, value: string) =>
	fireEvent.change(screen.getByLabelText(label), { target: { value } });

export const fieldValue = (label: string) =>
	(screen.getByLabelText(label) as HTMLInputElement).value;

export const buttonNamed = (name: string | RegExp) =>
	screen.getByRole("button", { name });

export const click = (name: string | RegExp) =>
	fireEvent.click(buttonNamed(name));

export const isDisabled = (el: HTMLElement) =>
	(el as HTMLButtonElement).disabled ||
	el.getAttribute("aria-disabled") === "true";

export const isChecked = (el: HTMLElement) =>
	(el as HTMLInputElement).checked === true ||
	el.getAttribute("aria-checked") === "true";

/** Presses an element (a radio, a row) as a click does. */
export const pick = (el: Element) => fireEvent.click(el);

export const choice = (name: string) => screen.getByRole("radio", { name });

/** The dialog is gone (it closes with a transition: wait). */
export const dialogClosed = () =>
	waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

/** True when no toast is on screen. */
export const noToast = () =>
	document.querySelector("[data-sonner-toast]") === null;

export const themeOf = () =>
	document.documentElement.getAttribute("data-theme");

export const settle = () =>
	act(async () => {
		await new Promise((resolve) => setTimeout(resolve, 50));
	});

// ------------------------------------------------------------ fake clocks
// Every timer faked: a test moves the clock itself. `until` retries an
// expectation while letting promises (the fake network) and React settle,
// without moving the clock.

export function useClock() {
	vi.useFakeTimers({ now: new Date("2026-12-19T12:00:00-03:00") });
}

export function releaseClock() {
	vi.useRealTimers();
}

export async function advance(ms: number) {
	await act(async () => {
		await vi.advanceTimersByTimeAsync(ms);
	});
}

export async function until<T>(check: () => T): Promise<T> {
	let last: unknown;
	for (let i = 0; i < 200; i += 1) {
		try {
			return check();
		} catch (error) {
			last = error;
			await advance(0);
		}
	}
	throw last;
}

// ------------------------------------------------------------- navigation

type Navigation = { href: string; locale?: string };

function navigations(): Navigation[] {
	const entries: { order: number; nav: Navigation }[] = [];
	for (const method of [router.push, router.replace]) {
		method.mock.calls.forEach((args, index) => {
			const [target, options] = args as [
				unknown,
				{ locale?: string } | undefined,
			];
			const href =
				typeof target === "string"
					? target
					: String((target as { pathname?: string }).pathname ?? "");
			entries.push({
				order: method.mock.invocationCallOrder[index] ?? 0,
				nav: { href, locale: options?.locale },
			});
		});
	}
	return entries.sort((a, b) => a.order - b.order).map((e) => e.nav);
}

/**
 * Where the last navigation leads, with the language in front: a next-intl
 * `push("/orgs", { locale })` and a plain `push("/en-US/orgs")` both read
 * "/en-US/orgs". Null when the router was not used.
 */
export function landedOn(current: Locale = "pt-BR"): string | null {
	const last = navigations().at(-1);
	if (!last) return null;
	if (/^\/(pt-BR|en-US)(\/|$)/.test(last.href)) return last.href;
	return `/${last.locale ?? current}${last.href}`;
}
