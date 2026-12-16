// SPEC-0020 (cookie preferences part): the cookie preferences dialog, opened
// from the cookie banner, uses the shared dialog. It closes with the close
// control, the save button and Escape; a press on the backdrop does not close it
// (R7). Its widths and looks are in the stories; jsdom has no layout.
//
// SPEC-0022 (v1.4) redesigns the dialog: collapsible category cards with
// switches, "Aceitar todos", "Confirmar", the "Marketing" category and every
// cookie of §8. Its tests are the AC-0022-* ones below. AC-0022-11, -15 and -31
// need a real browser and live in preferences-dialog.stories.tsx.
//
// Expected cookie names, purposes and durations are literals copied from §8,
// not read from COOKIE_INVENTORY or the message files.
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
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	ConsentProvider,
	useConsent,
} from "@/components/consent/consent-provider";
import { CookieBanner } from "@/components/consent/cookie-banner";
import { ThemeConsentSync } from "@/components/consent/theme-consent-sync";
import {
	type ConsentChoices,
	type ConsentRecord,
	createConsentRecord,
} from "@/lib/consent";
import { renderInLocale } from "./legal-harness";

vi.mock("@/i18n/navigation", async () =>
	(await import("./legal-harness")).localeNavigationMock(),
);
vi.mock("next/navigation", async () =>
	(await import("./legal-harness")).navigationMock(),
);

// AC-0022-23 switches reduced motion per test; the rest of motion/react is real.
const motion = vi.hoisted(() => ({ reduced: false }));
vi.mock("motion/react", async (importOriginal) => ({
	...(await importOriginal<typeof import("motion/react")>()),
	useReducedMotion: () => motion.reduced,
}));

beforeEach(() => {
	motion.reduced = false;
});
afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
	window.localStorage.clear();
});

// ------------------------------------------------------------------ helpers

type Written = { name: string; value: string };

/** A cookie store that records each write; `hold` keeps the writes pending. */
function stubCookieStore(options: { hold?: boolean; fail?: boolean } = {}) {
	const written: Written[] = [];
	let release: () => void = () => undefined;
	const gate = new Promise<void>((resolve) => {
		release = resolve;
	});
	vi.stubGlobal("cookieStore", {
		set: async (cookie: Written) => {
			if (options.fail) throw new Error("the browser refuses to store");
			written.push({ name: cookie.name, value: cookie.value });
			if (options.hold) await gate;
		},
	});
	const lastChoice = () => {
		const last = written.at(-1);
		return last
			? (JSON.parse(decodeURIComponent(last.value)).categories as unknown)
			: undefined;
	};
	return { written, release, lastChoice };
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

const TITLE = "Escolha como podemos usar as suas informações";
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

const isOn = (el: HTMLElement) => el.getAttribute("aria-checked") === "true";
const analytics = () => screen.getByRole("switch", { name: "Análise" });
const save = () => screen.getByRole("button", { name: "Confirmar" });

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
		expect(isOn(analytics())).toBe(true);

		const wall = backdrop();
		if (!wall) throw new Error("no backdrop in the page");
		mousePress(wall);
		await settle();

		expect(screen.getByRole("dialog", { name: TITLE })).toBeTruthy();
		expect(isOn(analytics())).toBe(true);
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
		expect(isOn(analytics())).toBe(false);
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

// ------------------------------------------------------------------ SPEC-0022

type Row = readonly [name: string, purpose: string, duration: string];
type Locale = "pt-BR" | "en-US";

const STAY_SIGNED_IN_PT =
	"Até você sair ou fechar o navegador; 30 dias se escolher continuar conectado";
const STAY_SIGNED_IN_EN =
	"Until you sign out or close the browser; 30 days if you choose to stay signed in";

// literals from SPEC-0022 §8, in its order
const NECESSARY: Record<Locale, readonly Row[]> = {
	"pt-BR": [
		["token", "Mantém você autenticado na sua conta.", "Até a sessão expirar"],
		[
			"refreshToken",
			"Renova sua sessão sem pedir a senha de novo.",
			STAY_SIGNED_IN_PT,
		],
		[
			"rememberMe",
			"Guarda se você escolheu continuar conectado.",
			STAY_SIGNED_IN_PT,
		],
		[
			"tenantId",
			"Guarda a organização em que você está trabalhando.",
			"Até você sair ou fechar o navegador; 1 ano se escolher continuar conectado",
		],
		[
			"planici_register_draft",
			"Guarda o e-mail e os dados de perfil enquanto você faz o cadastro (armazenamento da aba do navegador).",
			"Até você concluir o cadastro ou fechar a aba",
		],
		[
			"NEXT_LOCALE",
			"Guarda o idioma escolhido.",
			"Até você fechar o navegador",
		],
		["planici_consent", "Registra sua escolha de cookies.", "12 meses"],
		[
			"g_state",
			"Guarda que você fechou a janela de login do Google.",
			"6 meses",
		],
		[
			"cf_clearance",
			"Registra que você passou pela verificação de segurança do site, feita pela Cloudflare.",
			"1 ano",
		],
	],
	"en-US": [
		[
			"token",
			"Keeps you signed in to your account.",
			"Until the session expires",
		],
		[
			"refreshToken",
			"Renews your session without asking for your password again.",
			STAY_SIGNED_IN_EN,
		],
		[
			"rememberMe",
			"Stores whether you chose to stay signed in.",
			STAY_SIGNED_IN_EN,
		],
		[
			"tenantId",
			"Stores the organization you are working in.",
			"Until you sign out or close the browser; 1 year if you choose to stay signed in",
		],
		[
			"planici_register_draft",
			"Stores your e-mail and profile details while you sign up (browser tab storage).",
			"Until you finish signing up or close the tab",
		],
		[
			"NEXT_LOCALE",
			"Stores your selected language.",
			"Until you close the browser",
		],
		["planici_consent", "Records your cookie preferences.", "12 months"],
		[
			"g_state",
			"Stores that you closed the Google sign-in window.",
			"6 months",
		],
		[
			"cf_clearance",
			"Records that you passed the site's security check, run by Cloudflare.",
			"1 year",
		],
	],
};

const PREFERENCES: Record<Locale, readonly Row[]> = {
	"pt-BR": [
		[
			"theme",
			"Guarda a preferência de tema claro ou escuro (armazenamento local do navegador).",
			"Até você limpar os dados do site",
		],
		[
			"planici:sidebar-mode",
			"Guarda como a barra lateral se comporta (armazenamento local do navegador).",
			"Até você limpar os dados do site",
		],
	],
	"en-US": [
		[
			"theme",
			"Stores your light or dark mode preference in your browser's local storage.",
			"Until you clear the site's data",
		],
		[
			"planici:sidebar-mode",
			"Stores how the sidebar behaves in your browser's local storage.",
			"Until you clear the site's data",
		],
	],
};

const NONE: Record<Locale, string> = {
	"pt-BR": "Nenhum cookie desta categoria está em uso no momento.",
	"en-US": "No cookies in this category are currently in use.",
};

const NAMES: Record<Locale, readonly string[]> = {
	"pt-BR": ["Análise", "Necessários", "Preferências", "Marketing"],
	"en-US": ["Analytics", "Necessary", "Preferences", "Marketing"],
};

const ANALYTICS_DESCRIPTION: Record<Locale, string> = {
	"pt-BR": "Ajudam a entender erros e uso do produto para melhorá-lo.",
	"en-US": "Help us understand errors and product usage so we can improve it.",
};
const MARKETING_DESCRIPTION: Record<Locale, string> = {
	"pt-BR": "Ajudam a divulgar o Planici e a medir o resultado de campanhas.",
	"en-US": "Help us promote Planici and measure how campaigns perform.",
};

const TEXTS: Record<
	Locale,
	{
		title: string;
		subtitle: string;
		before: string;
		link: string;
		categories: string;
		acceptAll: string;
		confirm: string;
		alwaysOn: string;
		error: string;
	}
> = {
	"pt-BR": {
		title: "Escolha como podemos usar as suas informações",
		subtitle: "Privacidade e cookies",
		before:
			"Aqui você decide quais cookies o Planici pode usar. Os necessários ficam sempre ativos, porque sem eles o Planici não funciona. Saiba mais na nossa ",
		link: "Política de Privacidade",
		categories: "Categorias",
		acceptAll: "Aceitar todos",
		confirm: "Confirmar",
		alwaysOn: "Sempre ativo",
		error: "Não foi possível salvar suas preferências. Tente novamente.",
	},
	"en-US": {
		title: "Choose how we can use your information",
		subtitle: "Privacy and cookies",
		before:
			"Here you decide which cookies Planici can use. Necessary ones are always on, because Planici cannot work without them. Learn more in our ",
		link: "Privacy Policy",
		categories: "Categories",
		acceptAll: "Accept all",
		confirm: "Confirm",
		alwaysOn: "Always on",
		error: "Could not save your preferences. Try again.",
	},
};

const BANNER_REGION = "Sua privacidade";

function OpenPreferences() {
	const { openPreferences } = useConsent();
	return (
		<button type="button" onClick={openPreferences}>
			abrir preferências
		</button>
	);
}

function recordOf(choices: Partial<ConsentChoices>): ConsentRecord {
	return createConsentRecord({
		preferences: false,
		analytics: false,
		marketing: false,
		...choices,
	});
}

/** The banner, a way to reopen the dialog, and optionally the theme sync. */
function renderDialogPage(
	options: {
		locale?: Locale;
		initial?: ConsentRecord | null;
		sync?: boolean;
	} = {},
) {
	return renderInLocale(
		options.locale ?? "pt-BR",
		<ConsentProvider initial={options.initial ?? null}>
			{options.sync && <ThemeConsentSync />}
			<main>
				<p>Conteúdo da página</p>
			</main>
			<CookieBanner />
			<OpenPreferences />
		</ConsentProvider>,
	);
}

async function openDialog() {
	fireEvent.click(screen.getByRole("button", { name: "abrir preferências" }));
	return screen.findByRole("dialog");
}

const dialogEl = () => screen.getByRole("dialog");
const cardButton = (name: string) =>
	within(dialogEl()).getByRole("button", { name });
const switchOf = (name: string) =>
	within(dialogEl()).getByRole("switch", { name });
const press = (el: Element) => fireEvent.click(el);
const expanded = (name: string) =>
	cardButton(name).getAttribute("aria-expanded");
const tables = () => within(dialogEl()).queryAllByRole("table");

/** The region a card's button controls; it exists only while the card is open. */
function contentOf(name: string): HTMLElement {
	const id = cardButton(name).getAttribute("aria-controls");
	const content = id ? document.getElementById(id) : null;
	if (!content) throw new Error(`the card "${name}" has no content mounted`);
	return content;
}

async function openCard(name: string) {
	press(cardButton(name));
	await waitFor(() => expect(expanded(name)).toBe("true"));
	return contentOf(name);
}

/** The data rows of the card's table: name, purpose and duration of each. */
function cookiesOf(content: HTMLElement): string[][] {
	const table = within(content).getByRole("table");
	const headers = within(table)
		.getAllByRole("columnheader")
		.map((cell) => cell.textContent?.trim());
	expect(headers).toHaveLength(3);
	return within(table)
		.getAllByRole("row")
		.filter((row) => within(row).queryAllByRole("cell").length > 0)
		.map((row) =>
			within(row)
				.getAllByRole("cell")
				.map((cell) => cell.textContent?.trim() ?? ""),
		);
}

async function reopen() {
	pressEscape();
	await waitGone();
	return openDialog();
}

describe("cookie preferences dialog, SPEC-0022", () => {
	it.each([
		"pt-BR",
		"en-US",
	] as const)("AC-0022-01 shows the texts, four categories in order, Aceitar todos and no Rejeitar todos (%s)", async (locale) => {
		const text = TEXTS[locale];
		renderDialogPage({ locale });

		const panel = await openDialog();

		expect(screen.getByRole("dialog", { name: text.title })).toBe(panel);
		const subtitle = within(panel).getByText(text.subtitle);
		expect(subtitle.closest("h1,h2,h3,h4,h5,h6")).toBeNull();
		const link = within(panel).getByRole("link", {
			name: new RegExp(`^${text.link}`),
		});
		expect(link.parentElement?.textContent).toContain(text.before + text.link);
		expect(
			within(panel).getByRole("heading", { name: text.categories }),
		).toBeTruthy();
		expect(
			within(panel)
				.getAllByRole("heading", { level: 4 })
				.map((heading) => heading.textContent?.trim()),
		).toEqual([...NAMES[locale]]);
		expect(
			within(panel).getByRole("button", { name: text.acceptAll }),
		).toBeTruthy();
		expect(
			within(panel).getByRole("button", { name: text.confirm }),
		).toBeTruthy();
		expect(
			within(panel).queryByRole("button", {
				name: /^(Rejeitar todos|Reject all)$/,
			}),
		).toBeNull();
	});

	it("AC-0022-02 in en-US every text and every category's cookies are the en-US ones", async () => {
		const text = TEXTS["en-US"];
		renderDialogPage({ locale: "en-US" });
		const panel = await openDialog();

		expect(within(panel).getByText(text.alwaysOn)).toBeTruthy();
		expect(
			within(panel).getByRole("link", { name: /^Privacy Policy/ }).parentElement
				?.textContent,
		).toContain(text.before + text.link);
		const [analytics, necessary, preferences, marketing] = NAMES["en-US"] as [
			string,
			string,
			string,
			string,
		];

		const analyticsContent = await openCard(analytics);
		expect(analyticsContent.textContent).toContain(
			ANALYTICS_DESCRIPTION["en-US"],
		);
		expect(analyticsContent.textContent).toContain(NONE["en-US"]);
		const necessaryContent = await openCard(necessary);
		expect(cookiesOf(necessaryContent)).toEqual(
			NECESSARY["en-US"].map((row) => [...row]),
		);
		const preferencesContent = await openCard(preferences);
		expect(cookiesOf(preferencesContent)).toEqual(
			PREFERENCES["en-US"].map((row) => [...row]),
		);
		const marketingContent = await openCard(marketing);
		expect(marketingContent.textContent).toContain(
			MARKETING_DESCRIPTION["en-US"],
		);
		expect(marketingContent.textContent).toContain(NONE["en-US"]);
	});

	it("AC-0022-03 every card starts closed and every optional switch off, on each opening", async () => {
		renderDialogPage();
		await openDialog();

		for (const name of NAMES["pt-BR"]) expect(expanded(name)).toBe("false");
		for (const name of ["Análise", "Preferências", "Marketing"]) {
			expect(isOn(switchOf(name))).toBe(false);
		}
		expect(tables()).toHaveLength(0);

		await openCard("Necessários");
		await reopen();

		expect(expanded("Necessários")).toBe("false");
		expect(tables()).toHaveLength(0);
	});

	it("AC-0022-04 the switches follow the saved choice", async () => {
		renderDialogPage({ initial: recordOf({ preferences: true }) });
		await openDialog();

		expect(isOn(switchOf("Preferências"))).toBe(true);
		expect(isOn(switchOf("Análise"))).toBe(false);
	});

	it("AC-0022-05 Necessários shows Sempre ativo and its switch is on", async () => {
		renderDialogPage();
		await openDialog();

		expect(within(dialogEl()).getByText("Sempre ativo")).toBeTruthy();
		expect(isOn(switchOf("Necessários"))).toBe(true);
	});

	it("AC-0022-06 pressing the switch of Necessários leaves it on", async () => {
		renderDialogPage();
		await openDialog();

		press(switchOf("Necessários"));

		expect(isOn(switchOf("Necessários"))).toBe(true);
		expect(switchOf("Necessários").getAttribute("aria-disabled")).toBe("true");
	});

	it("AC-0022-07 pressing a name opens that card only", async () => {
		renderDialogPage();
		await openDialog();

		const content = await openCard("Necessários");

		expect(content.textContent).toContain("token");
		for (const other of ["Análise", "Preferências", "Marketing"]) {
			expect(expanded(other)).toBe("false");
		}
		expect(tables()).toHaveLength(1);
	});

	it("AC-0022-08 pressing the name again closes the card", async () => {
		renderDialogPage();
		await openDialog();
		await openCard("Necessários");

		press(cardButton("Necessários"));

		expect(expanded("Necessários")).toBe("false");
		await waitFor(() => expect(tables()).toHaveLength(0));
	});

	it("AC-0022-09 two cards stay open together", async () => {
		renderDialogPage();
		await openDialog();
		await openCard("Necessários");

		await openCard("Preferências");

		expect(expanded("Necessários")).toBe("true");
		expect(expanded("Preferências")).toBe("true");
		expect(tables()).toHaveLength(2);
	});

	it("AC-0022-10 pressing a switch turns it on and does not open the card", async () => {
		renderDialogPage();
		await openDialog();

		press(switchOf("Análise"));

		expect(isOn(switchOf("Análise"))).toBe(true);
		expect(expanded("Análise")).toBe("false");
		expect(tables()).toHaveLength(0);
	});

	it.each([
		"Análise",
		"Marketing",
	] as const)("AC-0022-12 the card %s says no cookie is in use", async (name) => {
		renderDialogPage();
		await openDialog();

		const content = await openCard(name);

		expect(content.textContent).toContain(NONE["pt-BR"]);
		expect(content.textContent).toContain(
			name === "Análise"
				? ANALYTICS_DESCRIPTION["pt-BR"]
				: MARKETING_DESCRIPTION["pt-BR"],
		);
		expect(within(content).queryByRole("table")).toBeNull();
	});

	it("AC-0022-13 Necessários lists exactly its nine cookies with purpose and duration", async () => {
		renderDialogPage();
		await openDialog();

		const content = await openCard("Necessários");

		expect(cookiesOf(content)).toEqual(
			NECESSARY["pt-BR"].map((row) => [...row]),
		);
		const headers = within(content)
			.getAllByRole("columnheader")
			.map((cell) => cell.textContent?.trim());
		expect(headers).toEqual(["Cookie", "Finalidade", "Duração"]);
	});

	it("AC-0022-14 Preferências lists exactly its two settings with purpose and duration", async () => {
		renderDialogPage();
		await openDialog();

		const content = await openCard("Preferências");

		expect(cookiesOf(content)).toEqual(
			PREFERENCES["pt-BR"].map((row) => [...row]),
		);
	});

	it("AC-0022-16 Confirmar saves the switches, closes the dialog and the banner goes away", async () => {
		const { lastChoice } = stubCookieStore();
		renderDialogPage();
		await openDialog();
		press(switchOf("Preferências"));

		press(within(dialogEl()).getByRole("button", { name: "Confirmar" }));

		await waitGone();
		expect(lastChoice()).toEqual({
			preferences: true,
			analytics: false,
			marketing: false,
		});
		expect(
			screen.queryByRole("region", { name: BANNER_REGION, hidden: true }),
		).toBeNull();
	});

	it("AC-0022-17 Aceitar todos saves all three categories and closes the dialog", async () => {
		const { lastChoice } = stubCookieStore();
		renderDialogPage();
		await openDialog();

		press(within(dialogEl()).getByRole("button", { name: "Aceitar todos" }));

		await waitGone();
		expect(lastChoice()).toEqual({
			preferences: true,
			analytics: true,
			marketing: true,
		});
	});

	it("AC-0022-20 a switch turned on and not confirmed is off when the dialog reopens, and nothing is saved", async () => {
		const { written } = stubCookieStore();
		renderDialogPage();
		await openDialog();
		press(switchOf("Análise"));
		expect(isOn(switchOf("Análise"))).toBe(true);

		await reopen();

		expect(isOn(switchOf("Análise"))).toBe(false);
		expect(written).toEqual([]);
	});

	it.each([
		"Confirmar",
		"Aceitar todos",
	] as const)("AC-0022-21 a refused store by %s keeps the dialog, the switches and the choice, and shows the alert", async (button) => {
		const { written } = stubCookieStore({ fail: true });
		renderDialogPage();
		await openDialog();
		press(switchOf("Preferências"));

		press(within(dialogEl()).getByRole("button", { name: button }));

		const alert = await within(dialogEl()).findByRole("alert");
		expect(alert.textContent).toContain(TEXTS["pt-BR"].error);
		expect(isOn(switchOf("Preferências"))).toBe(true);
		expect(isOn(switchOf("Análise"))).toBe(false);
		expect(isOn(switchOf("Marketing"))).toBe(false);
		// the choice in effect is still none: the banner waits and nothing was stored
		expect(written).toEqual([]);
		expect(
			screen.getByRole("region", { name: BANNER_REGION, hidden: true }),
		).toBeTruthy();
		await reopen();
		expect(isOn(switchOf("Preferências"))).toBe(false);
	});

	it.each([
		{
			locale: "pt-BR",
			link: "Política de Privacidade",
			href: "/pt-BR/privacy",
		},
		{ locale: "en-US", link: "Privacy Policy", href: "/en-US/privacy" },
	] as const)("AC-0022-22 the policy link opens in a new tab in the page's language and the dialog stays ($locale)", async ({
		locale,
		link,
		href,
	}) => {
		renderDialogPage({ locale });
		const panel = await openDialog();
		const preferences = within(panel).getByRole("switch", {
			name: NAMES[locale][2],
		});
		press(preferences);

		const anchor = within(panel).getByRole("link", {
			name: new RegExp(`^${link}`),
		});
		expect(anchor.getAttribute("target")).toBe("_blank");
		expect(anchor.getAttribute("href")).toBe(href);
		press(anchor);

		expect(screen.getByRole("dialog")).toBe(panel);
		expect(isOn(preferences)).toBe(true);
	});

	it("AC-0022-23 with reduced motion the opened card's content shows at once", async () => {
		motion.reduced = true;
		renderDialogPage();
		await openDialog();
		const button = cardButton("Necessários");

		press(button);
		// let effects and microtasks run, but no timer and no animation frame
		await act(async () => undefined);

		const content = contentOf("Necessários");
		expect(within(content).getByRole("table")).toBeTruthy();
		for (
			let el: HTMLElement | null = within(content).getByRole("table");
			el && el !== content.parentElement;
			el = el.parentElement
		) {
			expect(el.style.opacity).not.toBe("0");
			expect(el.style.height).not.toBe("0px");
		}
	});

	it("AC-0022-26 refusing Preferências erases the stored sidebar choice, on a page without a sidebar", async () => {
		stubCookieStore();
		window.localStorage.setItem("planici:sidebar-mode", "expanded");
		renderDialogPage({
			initial: recordOf({ preferences: true }),
			sync: true,
		});
		await openDialog();
		expect(window.localStorage.getItem("planici:sidebar-mode")).toBe(
			"expanded",
		);
		press(switchOf("Preferências"));
		expect(isOn(switchOf("Preferências"))).toBe(false);

		press(within(dialogEl()).getByRole("button", { name: "Confirmar" }));

		await waitFor(() =>
			expect(window.localStorage.getItem("planici:sidebar-mode")).toBeNull(),
		);
	});

	it("AC-0022-28 the three switches off and Confirmar refuse every optional category", async () => {
		const { lastChoice } = stubCookieStore();
		renderDialogPage({
			initial: recordOf({
				preferences: true,
				analytics: true,
				marketing: true,
			}),
		});
		await openDialog();
		for (const name of ["Análise", "Preferências", "Marketing"]) {
			expect(isOn(switchOf(name))).toBe(true);
			press(switchOf(name));
		}

		press(within(dialogEl()).getByRole("button", { name: "Confirmar" }));

		await waitGone();
		expect(lastChoice()).toEqual({
			preferences: false,
			analytics: false,
			marketing: false,
		});
	});

	it("AC-0022-34 the Análise card's description says nothing about advertising", async () => {
		renderDialogPage();
		await openDialog();

		const content = await openCard("Análise");

		expect(content.textContent).toContain(ANALYTICS_DESCRIPTION["pt-BR"]);
		expect(content.textContent).not.toMatch(
			/publicidade|propaganda|anúncio|rastreamento/i,
		);
	});
});
