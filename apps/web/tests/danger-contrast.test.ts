// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buttonVariants } from "@/components/ui/actions/button";

// WCAG AA for normal text.
const MIN_CONTRAST = 4.5;

const TOKENS = new URL("../src/styles/tokens/", import.meta.url);

function css(file: string): string {
	return readFileSync(new URL(file, TOKENS), "utf8");
}

function themeBlock(source: string, theme: "light" | "dark"): string {
	const block = source.match(
		new RegExp(`\\[data-theme="${theme}"\\]\\s*\\{([^}]*)\\}`),
	);
	if (!block) throw new Error(`no ${theme} block`);
	return block[1];
}

function tokensOf(theme: "light" | "dark"): Map<string, string> {
	const source = [
		css("primitives.css"),
		css("index.css"),
		themeBlock(css("semantic/text.css"), theme),
		themeBlock(css("semantic/background.css"), theme),
	].join("\n");
	return new Map(
		[...source.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2]]),
	);
}

function resolve(tokens: Map<string, string>, name: string): string {
	const value = tokens.get(name);
	if (!value) throw new Error(`unknown token ${name}`);
	const alias = value.match(/var\(\s*(--[\w-]+)\s*\)/);
	return alias ? resolve(tokens, alias[1]) : value.trim();
}

function luminance(hex: string): number {
	const [r, g, b] = [1, 3, 5]
		.map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255)
		.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
	const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
	return (light + 0.05) / (dark + 0.05);
}

// The color token behind a Tailwind color class, such as `hover:bg-background-…`.
function tokenFor(
	classes: string,
	state: string,
	utility: "text" | "bg",
	group: "text" | "background",
): string {
	const start = `${state}${utility}-`;
	const found = classes
		.split(" ")
		.find((name) => name.startsWith(`${start}${group}-`));
	if (!found) throw new Error(`no ${start}${group} class in "${classes}"`);
	return `--color-${found.slice(start.length)}`;
}

const STATES = [
	["idle", "", ""],
	["hovered", "group-hover/button:", "hover:"],
	["pressed", "group-active/button:", "active:"],
] as const;

describe("danger button contrast", () => {
	describe.each(["light", "dark"] as const)("%s theme", (theme) => {
		it.each(STATES)("is readable when %s", (_, labelState, rootState) => {
			const s = buttonVariants({ variant: "danger" });
			const tokens = tokensOf(theme);
			const text = tokenFor(s.label(), labelState, "text", "text");
			const background = tokenFor(s.root(), rootState, "bg", "background");

			expect(
				contrast(resolve(tokens, text), resolve(tokens, background)),
			).toBeGreaterThanOrEqual(MIN_CONTRAST);
		});
	});
});
