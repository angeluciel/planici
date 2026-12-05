import path from "node:path";
import createMDX from "@next/mdx";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const ip = process.env.IP_ADDRESS;

const nextConfig: NextConfig = {
	output: "standalone",
	outputFileTracingRoot: path.join(__dirname, "../../"),
	allowedDevOrigins: ip ? [ip] : [],
};

const withNextIntl = createNextIntlPlugin();

// SPEC-0013 P-7: Turbopack accepts MDX plugins only by name. rehype-slug gives each heading
// GitHub's id (github-slugger), so repeated headings get -1, -2 in page order.
// P-14: remark-gfm reads the Markdown tables of the legal texts.
const withMDX = createMDX({
	options: {
		remarkPlugins: [["remark-gfm"]],
		rehypePlugins: [["rehype-slug"]],
	},
});

export default withNextIntl(withMDX(nextConfig));
