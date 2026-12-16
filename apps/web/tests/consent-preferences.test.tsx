// SPEC-0020 (cookie preferences part): the cookie preferences dialog, opened
// from the cookie banner, uses the shared dialog. It closes with the close
// control, the save button and Escape; a press on the backdrop does not close it
// (R7). Its widths and looks are in the stories; jsdom has no layout.
//
// jsdom has no `cookieStore`; `stubCookieStore()` records what would be
// written, which is the stored choice.
import {
	act,
	cleanup,
	fireEvent,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ConsentProvider } from "@/components/consent/consent-provider";
import { CookieBanner } from "@/components/consent/cookie-banner";
import { renderInLocale } from "./legal-harness";

vi.mock("@/i18n/navigation", async () =>
	(await import("./legal-harness")).localeNavigationMock(),
);
vi.mock("next/navigation", async () =>
	(await import("./legal-harness")).navigationMock(),
);

afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
});

// ------------------------------------------------------------------ helpers

type Written = { name: string; value: string };

/** A cookie store that records each write; `hold` keeps the writes pending. */
function stubCookieStore(options: { hold?: boolean } = {}) {
	const written: Written[] = [];
	let release: () => void = () => undefined;
	const gate = new Promise<void>((resolve) => {
		release = resolve;
	});
	vi.stubGlobal("cookieStore", {
		set: async (cookie: Written) => {
			written.push({ name: cookie.name, value: cookie.value });
			if (options.hold) await gate;
		},
	});
	return { written, release };
}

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

function pressEscape() {
	const target = document.activeElement ?? document.body;
	fireEvent.keyDown(target, { key: "Escape", code: "Escape" });
	fireEvent.keyUp(target, { key: "Escape", code: "Escape" });
}

const TITLE = "Preferências de cookies";
const anyDialog = () => screen.queryByRole("dialog", { hidden: true });
const waitGone = () => waitFor(() => expect(anyDialog()).toBeNull());
const backdrop = () => document.querySelector<HTMLElement>(".bg-blanket");
const settle = (ms = 400) =>
	act(async () => {
		await new Promise((resolve) => setTimeout(resolve, ms));
	});

/** A page whose main region has no heading, with the banner outside it. */
function renderPageWithoutHeading() {
	return renderInLocale(
		"pt-BR",
		<ConsentProvider initial={null}>
			<main>
				<p>Conteúdo da página</p>
			</main>
			<CookieBanner />
		</ConsentProvider>,
	);
}

async function openFromBanner() {
	mousePress(screen.getByRole("button", { name: "Personalizar" }));
	return screen.findByRole("dialog", { name: TITLE });
}

const analytics = () =>
	screen.getByRole("checkbox", { name: "Análise" }) as HTMLInputElement;
const save = () => screen.getByRole("button", { name: "Salvar preferências" });

// ------------------------------------------------------------------ the tests

describe("cookie preferences dialog", () => {
	it("AC-0020-10 uses the shared frame over a backdrop in the blanket color", async () => {
		stubCookieStore();
		renderPageWithoutHeading();

		const panel = await openFromBanner();

		// the shared frame: Base UI's panel and backdrop, not a native <dialog>
		expect(document.querySelector("dialog")).toBeNull();
		expect(backdrop()).toBeTruthy();
		// 640 px; the stories measure what each width renders to
		expect(panel.className).toContain("min(40rem,");
		expect(
			within(panel).getByRole("button", { name: "Fechar Esc" }),
		).toBeTruthy();
		expect(within(panel).getByText("Sempre ativo")).toBeTruthy();
	});

	it("AC-0020-13 a backdrop press keeps the preferences and the unsaved choice", async () => {
		const { written } = stubCookieStore();
		renderPageWithoutHeading();
		await openFromBanner();
		fireEvent.click(analytics());
		expect(analytics().checked).toBe(true);

		const wall = backdrop();
		if (!wall) throw new Error("no backdrop in the page");
		mousePress(wall);
		await settle();

		expect(screen.getByRole("dialog", { name: TITLE })).toBeTruthy();
		expect(analytics().checked).toBe(true);
		expect(written).toEqual([]);
	});

	it("AC-0020-20 two quick presses on save store the choice once", async () => {
		const { written, release } = stubCookieStore({ hold: true });
		renderPageWithoutHeading();
		await openFromBanner();
		fireEvent.click(analytics());

		mousePress(save());
		mousePress(save());
		await settle(100);

		expect(written).toHaveLength(1);
		release();
		await waitGone();
		expect(written).toHaveLength(1);
	});

	it("AC-0020-31 Escape closes the preferences and saves nothing", async () => {
		const { written } = stubCookieStore();
		renderPageWithoutHeading();
		await openFromBanner();
		fireEvent.click(analytics());

		pressEscape();

		await waitGone();
		expect(written).toEqual([]);
		// the banner is still waiting for a choice, and a new opening starts from the saved choices
		expect(
			screen.getByRole("region", { name: "Sua privacidade" }),
		).toBeTruthy();
		await openFromBanner();
		expect(analytics().checked).toBe(false);
	});

	it("AC-0020-45 saving on a page with no heading focuses the main region", async () => {
		stubCookieStore();
		renderPageWithoutHeading();
		await openFromBanner();

		mousePress(save());

		await waitFor(() =>
			expect(
				screen.queryByRole("region", { name: "Sua privacidade" }),
			).toBeNull(),
		);
		await waitFor(() =>
			expect(document.activeElement).toBe(screen.getByRole("main")),
		);
	});

	it("saving on a page with a heading and no main region focuses the heading", async () => {
		stubCookieStore();
		renderInLocale(
			"pt-BR",
			<ConsentProvider initial={null}>
				<div>
					<h1>Entrar</h1>
				</div>
				<CookieBanner />
			</ConsentProvider>,
		);
		await openFromBanner();

		mousePress(save());

		await waitFor(() =>
			expect(
				screen.queryByRole("region", { name: "Sua privacidade" }),
			).toBeNull(),
		);
		await waitFor(() =>
			expect(document.activeElement).toBe(
				screen.getByRole("heading", { name: "Entrar" }),
			),
		);
	});
});
