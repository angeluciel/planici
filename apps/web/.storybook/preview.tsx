import addonA11y from "@storybook/addon-a11y";
import addonDocs from "@storybook/addon-docs";
import addonThemes, { withThemeByDataAttribute } from "@storybook/addon-themes";
import "../src/app/globals.css";

import { getMessages, type Locale } from "@planici/i18n";
import { definePreview } from "@storybook/nextjs-vite";
import { Noto_Sans, Noto_Sans_Display } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";

const notoSans = Noto_Sans({
	variable: "--font-noto-sans",
	subsets: ["latin"],
});
const notoSansDisplay = Noto_Sans_Display({
	variable: "--font-noto-sans-display",
	subsets: ["latin"],
});

// typography.css resolves these variables on :root, so they go on <html>, as in app/[lang]/layout.tsx.
document.documentElement.classList.add(
	notoSans.variable,
	notoSansDisplay.variable,
	"antialiased",
);

export default definePreview({
	// A definePreview preview loads only the addons listed here, not the ones in main.ts.
	// addonThemes() declares the `theme` global; without it the theme switch does nothing.
	addons: [addonThemes(), addonA11y(), addonDocs()],
	parameters: {
		layout: "padded",
		// Accessibility violations fail test:storybook (the default, "todo", only warns).
		a11y: { test: "error" },
		nextjs: { appDirectory: true },
	},
	globalTypes: {
		locale: {
			description: "Locale",
			toolbar: {
				title: "Locale",
				icon: "globe",
				items: ["pt-BR", "en-US"],
				dynamicTitle: true,
			},
		},
	},
	initialGlobals: { locale: "pt-BR" },
	decorators: [
		withThemeByDataAttribute({
			themes: { light: "light", dark: "dark" },
			defaultTheme: "light",
			attributeName: "data-theme",
		}),
		(Story, context) => {
			const locale = context.globals.locale as Locale;
			return (
				<NextIntlClientProvider locale={locale} messages={getMessages(locale)}>
					<Story />
				</NextIntlClientProvider>
			);
		},
	],
});
