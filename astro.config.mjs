// @ts-check

import { defineConfig } from "astro/config";
import { listOfflineFiles } from "./src/offline/list-files.ts";

export default defineConfig({
	site: "https://springwinds.band",
	output: "static",
	integrations: [listOfflineFiles()],
	// Small style files would otherwise be repeated inside every page.
	build: { inlineStylesheets: "never" },
	prerenderConflictBehavior: "error",
	// It lies over the player's bar, where Safari on iPhone takes the color for its address bar.
	devToolbar: { enabled: false },
});
