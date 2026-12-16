// SPEC-0021 AC-0021-01 to -22 (unit part): the menu that sets how the sidebar
// behaves, opened from the "Barra lateral" row of the wide-screen sidebar.
// AC-0021-23 and the geometry of AC-0021-01 and -20 belong to the Storybook
// story, because jsdom has no layout and no hit-testing.
//
// SPEC-0022 (AC-0022-24 to -26, -32, -33): the sidebar choice is remembered
// only with "preferências" allowed. The SPEC-0021 tests below that read or
// write the stored choice mount with it allowed; `mountOwn` builds a tree whose
// consent can change, for the cases where it does.
//
// Presses: `press()` of shell-harness sends `detail: 0` and no pointer type,
// which reads as the keyboard. `mousePress()` below is what a mouse sends.

import { getMessages } from "@planici/i18n";
import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { ThemeProvider } from "next-themes";
import { StrictMode } from "react";
import {
	afterEach,
	beforeEach,
	describe,
	expect,
	it,
	onTestFinished,
	vi,
} from "vitest";
import AppShell from "@/app/[lang]/(private)/orgs/_components/shell";
import { TenantGate } from "@/app/[lang]/(private)/orgs/[tenant]/tenant-gate";
import {
	ConsentProvider,
	useConsent,
} from "@/components/consent/consent-provider";
import { ThemeConsentSync } from "@/components/consent/theme-consent-sync";
import {
	type ConsentChoices,
	type ConsentRecord,
	createConsentRecord,
	DENY_ALL,
	THEME_STORAGE_KEY,
} from "@/lib/consent";
import {
	ANA_ID,
	findHeader,
	NARROW,
	press,
	pressEscape,
	renderShell,
	resetApi,
	resetShell,
	routeState,
	serveShell,
	setViewport,
	stubFetch,
	WIDE,
} from "./shell-harness";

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

// AC-0021-17 switches reduced motion per test; the rest of motion/react is real.
const motion = vi.hoisted(() => ({ reduced: false }));
vi.mock("motion/react", async (importOriginal) => ({
	...(await importOriginal<typeof import("motion/react")>()),
	useReducedMotion: () => motion.reduced,
}));

const STORAGE_KEY = "planici:sidebar-mode";

const TITLE = "Controle da barra lateral";
const ALWAYS_OPEN = "Sempre aberta";
const ALWAYS_CLOSED = "Sempre fechada";
const ON_HOVER = "Abrir ao passar o mouse";

beforeEach(() => {
	motion.reduced = false;
	resetApi();
	stubFetch();
	serveShell();
});
afterEach(() => {
	cleanup();
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
	resetShell();
});

// ------------------------------------------------------------------ helpers

// The SPEC-0021 tests remember the choice, so they mount with "preferências" allowed.
async function mount(
	options: { locale?: "pt-BR" | "en-US"; preferences?: boolean } = {},
) {
	const view = renderShell({ width: WIDE, preferences: true, ...options });
	await findHeader();
	return view;
}

// getByRole skips what the open menu hides from assistive technology, and the
// sidebar is one of those things while the menu is open.
const aside = (name = "Barra lateral") =>
	screen.getByRole("complementary", { name, hidden: true });
const row = (options: { aside?: string; title?: string } = {}) =>
	within(aside(options.aside)).getByRole("button", {
		name: options.title ?? TITLE,
		hidden: true,
	});
const stateOf = () => aside().getAttribute("data-state");
const modeOf = () => aside().getAttribute("data-mode");

const menuOrNull = () => screen.queryByRole("menu", { hidden: true });
const findMenu = (title = TITLE) => screen.findByRole("menu", { name: title });
const option = (menu: HTMLElement, name: string) =>
	within(menu).getByRole("menuitemradio", { name });
const isChecked = (el: HTMLElement) =>
	el.getAttribute("aria-checked") === "true";
const checkedNames = (menu: HTMLElement) =>
	within(menu)
		.getAllByRole("menuitemradio")
		.filter(isChecked)
		.map((el) => el.textContent?.trim());
const waitClosed = () => waitFor(() => expect(menuOrNull()).toBeNull());

const settle = () =>
	act(async () => {
		await new Promise((resolve) => setTimeout(resolve, 50));
	});

/** Opens the menu as the keyboard does (`detail: 0`). */
async function openWithKeyboard() {
	press(row());
	return findMenu();
}

/**
 * A mouse press: `pointerdown` typed as a mouse, `mousedown`, then `click`
 * with `detail: 1`. A browser also focuses what a mouse press lands on, so the
 * helper does too; the hazard of AC-0021-18 is focus left on the row.
 */
function mousePress(target: Element) {
	fireEvent.pointerDown(target, {
		pointerType: "mouse",
		pointerId: 1,
		isPrimary: true,
		button: 0,
	});
	fireEvent.mouseDown(target, { button: 0 });
	const focusable = target.closest<HTMLElement>("button, a[href], [tabindex]");
	if (focusable && !focusable.hasAttribute("disabled")) {
		act(() => focusable.focus());
	}
	fireEvent.click(target, { detail: 1, button: 0 });
}

/** A mouse pointer going from `from` to `to` (null: somewhere outside the app). */
function movePointer(from: Element | null, to: Element | null) {
	if (from) {
		fireEvent.pointerOut(from, {
			pointerType: "mouse",
			relatedTarget: to ?? document.body,
		});
	}
	if (to) {
		fireEvent.pointerOver(to, { pointerType: "mouse", relatedTarget: from });
		fireEvent.mouseMove(to);
	}
}

async function openWithMouse() {
	mousePress(row());
	return findMenu();
}

/** The scale in an inline `transform: scale(x)`; 1 when there is none. */
function scaleOf(el: HTMLElement): number {
	const match = /scale\(\s*([\d.]+)/.exec(el.style.transform);
	return match?.[1] ? Number(match[1]) : 1;
}

/**
 * Every scale the menu takes from now on, read at each change to the page. It
 * does not depend on when the test looks, as reading the live menu would.
 */
function recordMenuScales(): number[] {
	const scales: number[] = [];
	const observer = new MutationObserver(() => {
		const menu = document.querySelector<HTMLElement>('[role="menu"]');
		if (menu) scales.push(scaleOf(menu));
	});
	observer.observe(document.body, {
		childList: true,
		subtree: true,
		attributes: true,
		attributeFilter: ["style"],
	});
	onTestFinished(() => observer.disconnect());
	return scales;
}

// ------------------------------------------------------------------ the menu

describe("sidebar mode menu", () => {
	it("AC-0021-01 the row opens a menu and no dialog", async () => {
		await mount();
		expect(row().getAttribute("aria-expanded")).toBe("false");

		press(row());

		const menu = await findMenu();
		expect(menu).toBeTruthy();
		expect(row().getAttribute("aria-expanded")).toBe("true");
		// the old preferences dialog stays in the DOM, closed, so look for any <dialog>
		expect(document.querySelector("dialog")).toBeNull();
		expect(screen.queryByRole("dialog", { hidden: true })).toBeNull();
	});

	it("AC-0021-02 pt-BR title and options in order", async () => {
		await mount();

		const menu = await openWithKeyboard();

		expect(within(menu).getByText(TITLE)).toBeTruthy();
		expect(within(menu).getAllByRole("separator").length).toBeGreaterThan(0);
		expect(
			within(menu)
				.getAllByRole("menuitemradio")
				.map((el) => el.textContent?.trim()),
		).toEqual([ALWAYS_OPEN, ALWAYS_CLOSED, ON_HOVER]);
	});

	it("AC-0021-03 en-US title and options in order", async () => {
		await mount({ locale: "en-US" });

		press(row({ aside: "Sidebar", title: "Sidebar control" }));
		const menu = await findMenu("Sidebar control");

		expect(within(menu).getByText("Sidebar control")).toBeTruthy();
		expect(
			within(menu)
				.getAllByRole("menuitemradio")
				.map((el) => el.textContent?.trim()),
		).toEqual(["Always open", "Always closed", "Open on hover"]);
	});

	it("AC-0021-04 without a stored choice only Abrir ao passar o mouse is checked", async () => {
		await mount();

		const menu = await openWithKeyboard();

		expect(checkedNames(menu)).toEqual([ON_HOVER]);
	});

	it("AC-0021-05 Sempre aberta closes the menu and shows names without pointer or focus", async () => {
		await mount();
		const menu = await openWithMouse();

		mousePress(option(menu, ALWAYS_OPEN));

		await waitClosed();
		await waitFor(() => expect(stateOf()).toBe("expanded"));
		expect(modeOf()).toBe("expanded");
		expect(localStorage.getItem(STORAGE_KEY)).toBe("expanded");
	});

	it("AC-0021-06 Sempre fechada closes the menu and shows only icons under the pointer", async () => {
		await mount();
		movePointer(null, row());
		await waitFor(() => expect(stateOf()).toBe("expanded"));
		const menu = await openWithMouse();

		mousePress(option(menu, ALWAYS_CLOSED));
		await waitClosed();
		// the pointer goes over the sidebar again
		movePointer(null, row());

		expect(modeOf()).toBe("collapsed");
		await waitFor(() => expect(stateOf()).toBe("collapsed"));
		expect(localStorage.getItem(STORAGE_KEY)).toBe("collapsed");
	});

	it("AC-0021-07 Abrir ao passar o mouse shows names only with the pointer or focus inside", async () => {
		localStorage.setItem(STORAGE_KEY, "collapsed");
		await mount();
		await waitFor(() => expect(modeOf()).toBe("collapsed"));
		const menu = await openWithMouse();

		mousePress(option(menu, ON_HOVER));

		await waitClosed();
		expect(modeOf()).toBe("hover");
		expect(localStorage.getItem(STORAGE_KEY)).toBe("hover");
		await waitFor(() => expect(stateOf()).toBe("collapsed"));

		movePointer(null, row());
		expect(stateOf()).toBe("expanded");
		movePointer(row(), null);
		expect(stateOf()).toBe("collapsed");

		act(() => row().focus());
		expect(stateOf()).toBe("expanded");
		act(() => row().blur());
		expect(stateOf()).toBe("collapsed");
	});

	it("AC-0021-08 Sempre aberta survives a remount", async () => {
		const first = await mount();
		const menu = await openWithMouse();
		mousePress(option(menu, ALWAYS_OPEN));
		await waitClosed();
		first.unmount();

		await mount();

		await waitFor(() => expect(stateOf()).toBe("expanded"));
		const reopened = await openWithKeyboard();
		expect(checkedNames(reopened)).toEqual([ALWAYS_OPEN]);
	});

	it('AC-0021-09 a stored "collapsed" shows only icons and checks Sempre fechada', async () => {
		localStorage.setItem(STORAGE_KEY, "collapsed");

		await mount();

		await waitFor(() => expect(modeOf()).toBe("collapsed"));
		expect(stateOf()).toBe("collapsed");
		const menu = await openWithKeyboard();
		expect(checkedNames(menu)).toEqual([ALWAYS_CLOSED]);
	});

	it("AC-0021-10 Escape keeps the choice and returns focus to the row", async () => {
		localStorage.setItem(STORAGE_KEY, "expanded");
		await mount();
		await waitFor(() => expect(modeOf()).toBe("expanded"));
		const menu = await openWithKeyboard();

		pressEscape(menu);

		await waitClosed();
		await waitFor(() => expect(document.activeElement).toBe(row()));
		expect(modeOf()).toBe("expanded");
		expect(localStorage.getItem(STORAGE_KEY)).toBe("expanded");
	});

	it("AC-0021-11 an outside press keeps the choice", async () => {
		localStorage.setItem(STORAGE_KEY, "collapsed");
		await mount();
		await waitFor(() => expect(modeOf()).toBe("collapsed"));
		await openWithMouse();

		mousePress(document.body);

		await waitClosed();
		expect(modeOf()).toBe("collapsed");
		expect(localStorage.getItem(STORAGE_KEY)).toBe("collapsed");
	});

	it("AC-0021-12 arrow keys and Enter choose Sempre fechada and focus returns to the row", async () => {
		await mount();
		act(() => row().focus());
		fireEvent.keyDown(row(), { key: "Enter", code: "Enter" });
		const menu = await findMenu();
		const target = option(menu, ALWAYS_CLOSED);

		for (let i = 0; i < 4; i++) {
			if (
				document.activeElement === target ||
				target.hasAttribute("data-highlighted")
			) {
				break;
			}
			fireEvent.keyDown(document.activeElement ?? menu, {
				key: "ArrowDown",
				code: "ArrowDown",
			});
			await settle();
		}
		expect(
			document.activeElement === target ||
				target.hasAttribute("data-highlighted"),
		).toBe(true);
		fireEvent.keyDown(target, { key: "Enter", code: "Enter" });
		fireEvent.keyUp(target, { key: "Enter", code: "Enter" });

		await waitClosed();
		expect(modeOf()).toBe("collapsed");
		expect(localStorage.getItem(STORAGE_KEY)).toBe("collapsed");
		await waitFor(() => expect(document.activeElement).toBe(row()));
	});

	it("AC-0021-13 names stay while the pointer is on the menu", async () => {
		await mount();
		movePointer(null, row());
		await waitFor(() => expect(stateOf()).toBe("expanded"));
		const menu = await openWithMouse();

		// the pointer leaves the sidebar and lands on the menu
		movePointer(row(), menu);
		await settle();

		expect(stateOf()).toBe("expanded");

		// a press outside closes it: names go once the menu is closed
		movePointer(menu, null);
		mousePress(document.body);
		await waitClosed();
		await waitFor(() => expect(stateOf()).toBe("collapsed"));
	});

	it("AC-0021-14 narrowing closes the menu, and widening does not reopen it", async () => {
		await mount();
		await openWithKeyboard();

		setViewport(NARROW);

		await waitClosed();
		setViewport(WIDE);
		await settle();
		expect(menuOrNull()).toBeNull();
	});

	it("AC-0021-15 a menu named Controle da barra lateral with three radio options, one checked", async () => {
		await mount();

		const menu = await openWithKeyboard();

		expect(menu.getAttribute("role")).toBe("menu");
		const options = within(menu).getAllByRole("menuitemradio");
		expect(options).toHaveLength(3);
		expect(options.filter(isChecked)).toHaveLength(1);
		// the name of the menu is its title
		expect(screen.getByRole("menu", { name: TITLE })).toBe(menu);
	});

	it("AC-0021-16 a storage failure still applies Sempre fechada and shows no alert", async () => {
		await mount();
		const menu = await openWithMouse();
		vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
			throw new DOMException("quota", "QuotaExceededError");
		});

		mousePress(option(menu, ALWAYS_CLOSED));

		await waitClosed();
		expect(modeOf()).toBe("collapsed");
		expect(stateOf()).toBe("collapsed");
		expect(screen.queryAllByRole("alert", { hidden: true })).toHaveLength(0);
	});

	// With the mouse: from the keyboard the menu opens and closes at once, so it
	// would show no scale with or without reduced motion.
	describe("AC-0021-17 reduced motion", () => {
		it("AC-0021-17 with reduced motion the menu has no scale", async () => {
			motion.reduced = true;
			await mount();
			const scales = recordMenuScales();

			await openWithMouse();
			mousePress(document.body);
			await waitClosed();

			expect(new Set(scales)).toEqual(new Set([1]));
		});

		it("AC-0021-17 without reduced motion the menu opens from scale(0.96) and shrinks as it closes", async () => {
			motion.reduced = false;
			await mount();
			const scales = recordMenuScales();

			const menu = await openWithMouse();
			await waitFor(() => expect(scaleOf(menu)).toBe(1));
			expect(scales[0]).toBe(0.96);

			const opening = scales.length;
			mousePress(document.body);
			await waitClosed();
			expect(Math.min(...scales.slice(opening))).toBeLessThan(1);
		});
	});

	describe("AC-0021-18 closing by pointer with the pointer outside the sidebar", () => {
		it("AC-0021-18 after a pointer choice that keeps the mode only icons show", async () => {
			await mount();
			movePointer(null, row());
			await waitFor(() => expect(stateOf()).toBe("expanded"));
			const menu = await openWithMouse();
			const keep = option(menu, ON_HOVER);
			// the pointer leaves the sidebar and enters the option
			movePointer(row(), keep);

			mousePress(keep);

			await waitClosed();
			expect(modeOf()).toBe("hover");
			await waitFor(() => expect(stateOf()).toBe("collapsed"));
			expect(document.activeElement).not.toBe(row());
		});

		it("AC-0021-18 after an outside press only icons show", async () => {
			await mount();
			movePointer(null, row());
			await waitFor(() => expect(stateOf()).toBe("expanded"));
			const menu = await openWithMouse();
			const first = option(menu, ALWAYS_OPEN);
			// the pointer leaves the sidebar, crosses the menu and ends on the page
			movePointer(row(), first);
			movePointer(first, null);

			mousePress(document.body);

			await waitClosed();
			expect(modeOf()).toBe("hover");
			await waitFor(() => expect(stateOf()).toBe("collapsed"));
			expect(document.activeElement).not.toBe(row());
		});
	});

	it("AC-0021-19 opens from the icon with Sempre fechada, still only icons", async () => {
		localStorage.setItem(STORAGE_KEY, "collapsed");
		await mount();
		await waitFor(() => expect(modeOf()).toBe("collapsed"));
		const icon = row().querySelector("svg");
		if (!icon) throw new Error("the row has no icon");

		mousePress(icon);

		const menu = await findMenu();
		expect(checkedNames(menu)).toEqual([ALWAYS_CLOSED]);
		expect(stateOf()).toBe("collapsed");
	});

	it("AC-0021-20 a second press on the row closes it and keeps the choice", async () => {
		localStorage.setItem(STORAGE_KEY, "expanded");
		await mount();
		await waitFor(() => expect(modeOf()).toBe("expanded"));
		await openWithMouse();

		mousePress(row());

		await waitClosed();
		// the same press must not reopen it
		await settle();
		expect(menuOrNull()).toBeNull();
		expect(modeOf()).toBe("expanded");
		expect(localStorage.getItem(STORAGE_KEY)).toBe("expanded");
	});

	it("AC-0021-20 a second press on the row by keyboard closes it and keeps the choice", async () => {
		localStorage.setItem(STORAGE_KEY, "collapsed");
		await mount();
		await waitFor(() => expect(modeOf()).toBe("collapsed"));
		await openWithKeyboard();

		press(row());

		await waitClosed();
		await settle();
		expect(menuOrNull()).toBeNull();
		expect(modeOf()).toBe("collapsed");
		expect(localStorage.getItem(STORAGE_KEY)).toBe("collapsed");
	});

	it("AC-0021-21 choosing the current option only closes it", async () => {
		localStorage.setItem(STORAGE_KEY, "expanded");
		await mount();
		await waitFor(() => expect(modeOf()).toBe("expanded"));
		const menu = await openWithMouse();

		mousePress(option(menu, ALWAYS_OPEN));

		await waitClosed();
		expect(modeOf()).toBe("expanded");
		expect(stateOf()).toBe("expanded");
		expect(localStorage.getItem(STORAGE_KEY)).toBe("expanded");
	});

	it("AC-0021-22 the row's name, aria-haspopup and aria-expanded", async () => {
		await mount();

		const closed = within(aside()).getByRole("button", { name: TITLE });
		expect(closed.getAttribute("aria-haspopup")).toBe("menu");
		expect(closed.getAttribute("aria-expanded")).toBe("false");
		expect(closed.textContent).toContain("Barra lateral");

		press(closed);
		await findMenu();

		expect(row().getAttribute("aria-haspopup")).toBe("menu");
		expect(row().getAttribute("aria-expanded")).toBe("true");
	});
});

// ------------------------------------------------------------------ SPEC-0022

const allowed = () => createConsentRecord({ ...DENY_ALL, preferences: true });

/** Test buttons that change the consent the way the cookie dialog does. */
function ChangeConsent() {
	const { save } = useConsent();
	const press = (choices: ConsentChoices) => () => void save(choices);
	return (
		<>
			<button type="button" onClick={press({ ...DENY_ALL, preferences: true })}>
				permitir preferências
			</button>
			<button type="button" onClick={press(DENY_ALL)}>
				recusar preferências
			</button>
		</>
	);
}

/**
 * The page as the app mounts it, with a consent that can change: theme,
 * messages, consent, the theme and sidebar sync, the organization gate and the
 * shell. `renderShell` fixes the consent at mount, so these cases build their own.
 */
async function mountOwn(
	initial: ConsentRecord | null,
	options: { strict?: boolean } = {},
) {
	setViewport(WIDE);
	routeState.params = { lang: "pt-BR", tenant: ANA_ID };
	routeState.pathname = `/orgs/${ANA_ID}/clients`;
	const page = (
		<ThemeProvider
			attribute="data-theme"
			defaultTheme="system"
			storageKey={THEME_STORAGE_KEY}
			enableSystem
		>
			<NextIntlClientProvider locale="pt-BR" messages={getMessages("pt-BR")}>
				<ConsentProvider initial={initial}>
					<ThemeConsentSync />
					<ChangeConsent />
					<TenantGate tenantId={ANA_ID}>
						<AppShell>
							<p>page</p>
						</AppShell>
					</TenantGate>
				</ConsentProvider>
			</NextIntlClientProvider>
		</ThemeProvider>
	);
	const view = render(options.strict ? <StrictMode>{page}</StrictMode> : page);
	await findHeader();
	return view;
}

async function chooseAlwaysOpen() {
	const menu = await openWithMouse();
	mousePress(option(menu, ALWAYS_OPEN));
	await waitClosed();
	await waitFor(() => expect(stateOf()).toBe("expanded"));
}

const stored = () => localStorage.getItem(STORAGE_KEY);
const choose = (name: string) =>
	fireEvent.click(screen.getByRole("button", { name }));

describe("sidebar choice and cookie consent, SPEC-0022", () => {
	beforeEach(() => {
		// what the consent provider writes when a choice is saved
		vi.stubGlobal("cookieStore", { set: async () => undefined });
	});

	it("AC-0022-24 with preferências allowed, Sempre aberta survives a remount, also under StrictMode", async () => {
		const first = await mountOwn(allowed(), { strict: true });
		await chooseAlwaysOpen();
		expect(stored()).toBe("expanded");
		first.unmount();

		await mountOwn(allowed(), { strict: true });

		await waitFor(() => expect(stateOf()).toBe("expanded"));
		expect(modeOf()).toBe("expanded");
		expect(stored()).toBe("expanded");
	});

	it("AC-0022-25 with preferências refused, Sempre aberta is forgotten on a remount", async () => {
		const first = await mount({ preferences: false });
		await chooseAlwaysOpen();
		first.unmount();

		await mount({ preferences: false });
		await settle();

		expect(modeOf()).toBe("hover");
		expect(stored()).toBeNull();
	});

	it("AC-0022-26 refusing preferências erases the stored sidebar choice, with the sidebar on the page", async () => {
		await mountOwn(allowed());
		await chooseAlwaysOpen();
		expect(stored()).toBe("expanded");

		choose("recusar preferências");

		await waitFor(() => expect(stored()).toBeNull());
	});

	it("AC-0022-32 with no cookie choice made, a stored mode is erased and not applied", async () => {
		localStorage.setItem(STORAGE_KEY, "expanded");

		await mountOwn(null);
		await settle();

		expect(modeOf()).toBe("hover");
		expect(stored()).toBeNull();
	});

	it("AC-0022-33 allowing preferências remembers the mode in use, and it survives a reload", async () => {
		const first = await mountOwn(null);
		await chooseAlwaysOpen();
		// nothing is remembered while the category is not allowed
		expect(stored()).toBeNull();

		choose("permitir preferências");

		await waitFor(() => expect(stored()).toBe("expanded"));
		first.unmount();
		await mountOwn(allowed());
		await waitFor(() => expect(stateOf()).toBe("expanded"));
	});
});
