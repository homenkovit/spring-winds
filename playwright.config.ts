import { defineConfig } from "@playwright/test";

const PORT = 4399;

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
		command: `pnpm build && pnpm preview --port ${PORT} --ignore-lock`,
		url: `http://localhost:${PORT}`,
	},
});
