import { availableParallelism } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mdx from "@mdx-js/rollup";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import react from "@vitejs/plugin-react";
import { playwright } from "@vitest/browser-playwright";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import tsconfigPaths from "vite-tsconfig-paths";
import { defineConfig } from "vitest/config";

export default defineConfig({
	root: fileURLToPath(new URL(".", import.meta.url)),
	resolve: {
		alias: {
			"client-only": fileURLToPath(
				new URL("./tests/stubs/client-only.ts", import.meta.url),
			),
			"@/": fileURLToPath(new URL("./src/", import.meta.url)),
			"@planici/schemas": fileURLToPath(
				new URL("../../packages/schemas/src/index.ts", import.meta.url),
			),
			"@planici/i18n": fileURLToPath(
				new URL("../../packages/i18n/index.ts", import.meta.url),
			),
		},
	},
	test: {
		// Vitest defaults to cores - 1, which is a single worker on a 2-core machine.
		maxWorkers: Math.max(2, availableParallelism() - 1),
		coverage: {
			provider: "v8",
			// @planici/schemas is aliased to its source above, so the web tests exercise it too.
			include: [
				"src/**/*.{ts,tsx}",
				`${fileURLToPath(new URL("../../packages/schemas/src/", import.meta.url))}**/*.ts`,
			],
			// Needed to report files outside this app's root (packages/schemas).
			allowExternal: true,
			// lcov paths relative to the repository root (apps/web/src/...), so SonarCloud can tell web and api files apart.
			reporter: [
				"text",
				"html",
				[
					"lcov",
					{ projectRoot: fileURLToPath(new URL("../..", import.meta.url)) },
				],
			],
		},
		projects: [
			{
				extends: true,
				// SPEC-0013 R-3, P-14: .mdx fixtures compile with the same plugins the build uses (next.config.ts).
				plugins: [
					tsconfigPaths(),
					{
						enforce: "pre",
						...mdx({ remarkPlugins: [remarkGfm], rehypePlugins: [rehypeSlug] }),
					},
					react({ include: /\.(mdx|js|jsx|ts|tsx)$/ }),
				],
				test: {
					name: "unit",
					// The pre-push hook runs api and web tests at once; on 2 cores the heaviest
					// screens pass the default 5 s.
					testTimeout: 15_000,
					environment: "jsdom",
					include: ["tests/**/*.test.{ts,tsx}"],
					setupFiles: ["./tests/setup.ts"],
					clearMocks: true,
					// SPEC-0014 R10: the agenda reads and writes times in the device's zone.
					env: { TZ: "America/Sao_Paulo" },
					// next-intl imports `next/server` without an extension; inlining lets the real
					// middleware and navigation load in tests (SPEC-0013 legal-proxy.test.ts).
					server: { deps: { inline: ["next-intl"] } },
				},
			},
			{
				extends: true,
				plugins: [
					storybookTest({
						configDir: path.join(import.meta.dirname, ".storybook"),
					}),
				],
				test: {
					name: "storybook",
					browser: {
						enabled: true,
						headless: true,
						provider: playwright({}),
						instances: [{ browser: "chromium" }],
					},
				},
			},
		],
	},
});
