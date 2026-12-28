// @ts-check

import { defineConfig } from "astro/config";

export default defineConfig({
	output: "static",
	// Two files for one page or content entry fail the build.
	prerenderConflictBehavior: "error",
});
