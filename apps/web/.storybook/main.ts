import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { defineMain } from "@storybook/nextjs-vite/node";
import { mergeConfig } from "vite";

/**
 * This function is used to resolve the absolute path of a package.
 * It is needed in projects that are set up within a monorepo.
 */
function getAbsolutePath(value: string) {
	return dirname(fileURLToPath(import.meta.resolve(`${value}/package.json`)));
}
export default defineMain({
	stories: ["../src/**/*.mdx", "../src/**/*.stories.@(js|jsx|mjs|ts|tsx)"],
	addons: [
		getAbsolutePath("@chromatic-com/storybook"),
		getAbsolutePath("@storybook/addon-vitest"),
		getAbsolutePath("@storybook/addon-a11y"),
		getAbsolutePath("@storybook/addon-docs"),
		getAbsolutePath("@storybook/addon-themes"),
		getAbsolutePath("@storybook/addon-mcp"),
	],
	framework: getAbsolutePath("@storybook/nextjs-vite"),
	staticDirs: ["../public"],
	viteFinal: (config) =>
		mergeConfig(config, {
			resolve: {
				alias: {
					"@planici/schemas": fileURLToPath(
						new URL("../../../packages/schemas/src/index.ts", import.meta.url),
					),
					"@planici/i18n": fileURLToPath(
						new URL("../../../packages/i18n/index.ts", import.meta.url),
					),
				},
			},
		}),
});
