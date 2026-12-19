// Shared test harness for the SPEC-0011 web tests (profile page, dialogs, e-mail
// change, preferences, phone, account menu, login landing). The BFF is faked at
// the axios adapter and global fetch (forms-harness); the pages run with the
// real clients, real components and the real pt-BR / en-US messages. No
// assertions about the system under test live here.
//
// ============================ INTENDED CONTRACT ============================
// What the tests expect the implementation to look like (SPEC-0011 §11, "Web").
// Where the spec leaves a detail open, this is the choice the tests make;
// change the code to match, or raise it with the owner, not the other way round.
//
// Modules (all default exports are components, none takes props except layouts)
//   @/lib/profile                      ProfileProvider ({ children }): loads
//       GET /api/auth/me once, unless a sign-in already put the Profile in the
//       store (see login-landing.test.tsx); exposes useProfile() to the app
//   @/app/[lang]/(private)/me/layout   profile navigation + app header (desktop
//       only) + "Voltar ao app"; reads GET /api/tenants/active once
//   @/app/[lang]/(private)/me/page                          Dados pessoais (/@me)
//   @/app/[lang]/(private)/me/account/page                  Dados pessoais (/@me/account)
//   @/app/[lang]/(private)/me/preferences/page              Preferências
//   @/app/[lang]/(private)/me/preferences/appearance/page   Aparência
//   @/app/[lang]/(private)/me/preferences/time-format/page  Formato de hora
//   The account menu, the org shell and the Agenda read the same ProfileProvider.
//
// Network (the fake server below speaks the BFF contract of bff-profile-routes.test.ts)
//   GET /api/auth/me, PATCH /api/auth/me, PATCH /api/auth/me/preferences,
//   PATCH /api/auth/me/phone, POST /api/auth/me/email/code (202, no body),
//   POST /api/auth/me/email, GET /api/tenants/active
//   The page's language goes to the code request as `locale`.
//
// DOM the tests rely on (roles and names first)
//   links               "Voltar ao app" (href "/orgs/<tenant>" or "/orgs"), "Conta"
//                       and "Preferências" (side bar on desktop, rows on phones;
//                       the current one has aria-current="page"), "Aparência",
//                       "Formato de hora" (rows of Preferências), back links
//                       "Perfil" and "Preferências" on phone sub-pages
//   side bar            role navigation named "Perfil" (desktop only)
//   Dados pessoais      a heading with the title, and a role list named by it whose
//                       listitems are the rows: the label as text, the value as
//                       text, and a button inside the row when it opens a dialog
//   placeholders        data-testid="profile-placeholder", one per row, while loading;
//                       the loading text "Carregando seu perfil…" is in the DOM
//   load error          the text and a button "Tentar novamente"
//   dialogs             role dialog named by the title; fields by label
//                       (Nome, Sobrenome, Apelido, Novo e-mail, Senha atual, Código,
//                       País, Número); a field message is text near the field;
//                       "Fechar", "Cancelar", "Salvar" ("Salvando" while busy)
//   code input          the label "Código" (a single input, as OtpInput renders)
//   choices             role radio named by the option ("English (US)", "Escuro",
//                       "24 horas"...), checked state in aria-checked or checked
//   toasts              sonner's: plain text in the document
// ===========================================================================

import { getMessages } from "@planici/i18n";
import { act, type RenderResult, render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { ThemeProvider } from "next-themes";
import { type ReactNode, useState } from "react";
import AccountPage from "@/app/[lang]/(private)/me/account/page";
import MeLayout from "@/app/[lang]/(private)/me/layout";
import MePage from "@/app/[lang]/(private)/me/page";
import AppearancePage from "@/app/[lang]/(private)/me/preferences/appearance/page";
import PreferencesPage from "@/app/[lang]/(private)/me/preferences/page";
import TimeFormatPage from "@/app/[lang]/(private)/me/preferences/time-format/page";
import AppShell from "@/app/[lang]/(private)/orgs/_components/shell";
import { TenantGate } from "@/app/[lang]/(private)/orgs/[tenant]/tenant-gate";
import { ConsentProvider } from "@/components/consent/consent-provider";
import { ThemeConsentSync } from "@/components/consent/theme-consent-sync";
import { ToastProvider } from "@/components/ui/feedback/toast";
import {
	createConsentRecord,
	DENY_ALL,
	THEME_STORAGE_KEY,
} from "@/lib/consent";
import { ProfileProvider } from "@/lib/profile";
import { routeState } from "./forms-harness";
import type { Locale } from "./profile-server";
import { ANA_ID, setViewport } from "./shell-harness";

export * from "./profile-server";

// --------------------------------------------------------------- rendering

export type PageKey =
	| "personal"
	| "account"
	| "preferences"
	| "appearance"
	| "time-format";

const PAGES: Record<PageKey, { Page: () => ReactNode; path: string }> = {
	personal: { Page: MePage, path: "/@me" },
	account: { Page: AccountPage, path: "/@me/account" },
	preferences: { Page: PreferencesPage, path: "/@me/preferences" },
	appearance: { Page: AppearancePage, path: "/@me/preferences/appearance" },
	"time-format": {
		Page: TimeFormatPage,
		path: "/@me/preferences/time-format",
	},
};

function providers(locale: Locale, children: ReactNode): ReactNode {
	const record = createConsentRecord({ ...DENY_ALL, preferences: false });
	return (
		<ThemeProvider
			attribute="data-theme"
			defaultTheme="system"
			storageKey={THEME_STORAGE_KEY}
			enableSystem
		>
			<NextIntlClientProvider locale={locale} messages={getMessages(locale)}>
				<ConsentProvider initial={record}>
					<ThemeConsentSync />
					<ToastProvider>
						<ProfileProvider>{children}</ProfileProvider>
					</ToastProvider>
				</ConsentProvider>
			</NextIntlClientProvider>
		</ThemeProvider>
	);
}

function pointRouteAt(locale: Locale, path: string) {
	routeState.params = { lang: locale };
	routeState.pathname = path;
	routeState.search = "";
}

export type ProfileRenderOptions = {
	page?: PageKey;
	locale?: Locale;
	/** Viewport width in px; default: whatever setViewport last set (1280). */
	width?: number;
};

/** One profile page inside the profile layout, the provider and the app's providers. */
export function renderProfile(
	options: ProfileRenderOptions = {},
): RenderResult {
	const { Page, path } = PAGES[options.page ?? "personal"];
	const locale = options.locale ?? "pt-BR";
	if (options.width !== undefined) setViewport(options.width);
	else setViewport(1280);
	pointRouteAt(locale, path);
	return render(
		providers(
			locale,
			<MeLayout>
				<Page />
			</MeLayout>,
		),
	);
}

export type PrivateView = "org" | PageKey;

export type PrivateApp = RenderResult & {
	/** Moves to another page of the private area; the profile provider stays mounted. */
	goTo: (view: PrivateView) => void;
};

/**
 * The private area as the app builds it: one ProfileProvider above both the
 * organization shell (the clients page of "Studio Ana", behind its gate) and the
 * profile pages. `goTo` switches the page under the provider, as a client
 * navigation does.
 */
export function renderPrivateApp(
	options: { start?: PrivateView; locale?: Locale; width?: number } = {},
): PrivateApp {
	const locale = options.locale ?? "pt-BR";
	if (options.width !== undefined) setViewport(options.width);
	else setViewport(1280);
	let current: PrivateView = options.start ?? "org";
	let setView: (view: PrivateView) => void = () => undefined;

	function point(view: PrivateView) {
		if (view === "org") {
			routeState.params = { lang: locale, tenant: ANA_ID };
			routeState.pathname = `/orgs/${ANA_ID}/clients`;
		} else {
			pointRouteAt(locale, PAGES[view].path);
		}
	}

	function Switch() {
		const [view, set] = useState<PrivateView>(current);
		setView = set;
		if (view === "org") {
			return (
				<TenantGate tenantId={ANA_ID}>
					<AppShell>
						<p>page</p>
					</AppShell>
				</TenantGate>
			);
		}
		const { Page } = PAGES[view];
		return (
			<MeLayout>
				<Page />
			</MeLayout>
		);
	}

	point(current);
	const result = render(providers(locale, <Switch />));
	return Object.assign(result, {
		goTo: (view: PrivateView) => {
			current = view;
			point(view);
			act(() => setView(view));
		},
	});
}
