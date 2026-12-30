import type { AstroUserConfig } from "astro";
import site from "../../astro.config.mjs";

// The site with made-up releases. Its folders are its own, so that they never get into `dist`.
export default {
	...site,
	publicDir: "tests/site/public",
	outDir: "node_modules/.test-site/dist",
	cacheDir: "node_modules/.test-site/cache",
} satisfies AstroUserConfig;
