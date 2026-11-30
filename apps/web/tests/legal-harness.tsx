// Shared helpers for the SPEC-0013 web tests (locale-aware rendering and
// navigation fakes). No assertions live here.
//
// The real `@/i18n/navigation` (next-intl createNavigation) cannot be loaded by
// vitest as configured: next-intl imports "next/navigation" without an
// extension and is not inlined. `localeNavigationMock` stands in for it with
// the one behavior these tests rely on: `Link` prefixes the page's locale,
// exactly as next-intl does with `localePrefix: "always"`.

import { getMessages, type Locale } from "@planici/i18n";
import { type RenderResult, render } from "@testing-library/react";
import { createTranslator, NextIntlClientProvider, useLocale } from "next-intl";
import {
	createElement,
	type ReactNode,
	useMemo,
	useSyncExternalStore,
} from "react";
import { type Mock, vi } from "vitest";

export function renderInLocale(locale: Locale, ui: ReactNode): RenderResult {
	return render(
		<NextIntlClientProvider locale={locale} messages={getMessages(locale)}>
			{ui}
		</NextIntlClientProvider>,
	);
}

export function translator(locale: Locale, namespace: string) {
	return createTranslator({
		locale,
		messages: getMessages(locale),
		namespace,
	} as never) as unknown as (
		key: string,
		values?: Record<string, unknown>,
	) => string;
}

// ------------------------------------------------------------ navigation

type Listener = () => void;
const nav = { search: "", listeners: new Set<Listener>() };

const subscribe = (listener: Listener) => {
	nav.listeners.add(listener);
	return () => nav.listeners.delete(listener);
};

function navigate(href: unknown) {
	const target = typeof href === "string" ? href : "";
	nav.search = target.split("?")[1] ?? "";
	for (const listener of nav.listeners) listener();
}

export const router: Record<
	"push" | "replace" | "back" | "forward" | "refresh" | "prefetch",
	Mock
> = {
	push: vi.fn((href: unknown) => navigate(href)),
	replace: vi.fn((href: unknown) => navigate(href)),
	back: vi.fn(),
	forward: vi.fn(),
	refresh: vi.fn(),
	prefetch: vi.fn(),
};

export function resetNavigation() {
	nav.search = "";
	for (const fn of Object.values(router)) fn.mockClear();
}

/** `next/navigation` where router.push/replace move the `?step=` the flow reads. */
export function navigationMock(): Record<string, unknown> {
	return {
		useRouter: () => router,
		usePathname: () => "/pt-BR/register",
		useParams: () => ({ lang: "pt-BR" }),
		useSearchParams: () => {
			const search = useSyncExternalStore(
				subscribe,
				() => nav.search,
				() => nav.search,
			);
			return useMemo(() => new URLSearchParams(search), [search]);
		},
		notFound: () => {
			throw new Error("NEXT_NOT_FOUND");
		},
		redirect: vi.fn(),
	};
}

/** `@/i18n/navigation` whose Link keeps the page's language in the address. */
export function localeNavigationMock(): Record<string, unknown> {
	return {
		Link: ({
			href,
			children,
			...rest
		}: { href: string; children?: ReactNode } & Record<string, unknown>) => {
			const locale = useLocale();
			return createElement(
				"a",
				{ ...rest, href: `/${locale}${href === "/" ? "" : href}` },
				children,
			);
		},
		useRouter: () => router,
		usePathname: () => "/",
		redirect: vi.fn(),
		getPathname: vi.fn(),
	};
}
