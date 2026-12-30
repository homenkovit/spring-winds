import { defineConfig } from "@playwright/test";

const PORT = 4399;
const CONFIG = "tests/site/astro.config.ts";

export default defineConfig({
	testDir: "tests",
	use: {
		baseURL: `http://localhost:${PORT}`,
		channel: "chrome",
		// A virtual output that runs in real time, so the tests do not depend on the sound card.
		launchOptions: { args: ["--disable-audio-output"] },
	},
	webServer: {
		// --ignore-lock keeps the server in the foreground, where Playwright can stop it.
		command: `pnpm build --config ${CONFIG} && pnpm preview --config ${CONFIG} --port ${PORT} --ignore-lock`,
		env: { CONTENT_DIR: "tests/site/content" },
		url: `http://localhost:${PORT}`,
	},
});
