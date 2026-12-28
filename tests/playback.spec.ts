import { expect, type Page, test } from "@playwright/test";

declare global {
	interface Window {
		probe: { audio: HTMLAudioElement; events: string[] };
	}
}

// The player keeps its audio element out of the page, so catch it when it is created.
test.beforeEach(async ({ page }) => {
	await page.addInitScript(() => {
		window.Audio = new Proxy(window.Audio, {
			construct(Native, args) {
				const audio = new Native(...args);
				const events: string[] = [];
				for (const type of ["pause", "emptied", "waiting", "seeking"]) {
					audio.addEventListener(type, () => events.push(type));
				}
				window.probe = { audio, events };
				return audio;
			},
		});
	});
});

const playhead = (page: Page) => page.evaluate(() => window.probe.audio.currentTime);
const src = (page: Page) => page.evaluate(() => new URL(window.probe.audio.src).pathname);

async function waitForSound(page: Page) {
	await expect.poll(() => playhead(page)).toBeGreaterThan(0.3);
}

test("music goes on through links and the back button", async ({ page }) => {
	await page.goto("/");
	await page.getByRole("main").getByRole("button", { name: "Play Alpine Vic" }).click();
	await waitForSound(page);

	// A full page load would lose this probe, its event log and the clock reference.
	const start = await page.evaluate(() => {
		window.probe.events.length = 0;
		return { wall: performance.now(), audio: window.probe.audio.currentTime };
	});

	const nav = page.getByRole("navigation");
	await nav.getByRole("link", { name: "Releases" }).click();
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Releases");
	await page.getByRole("main").getByRole("link", { name: "Alpine Vic" }).click();
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Alpine Vic");
	// Buttons on a page that has just arrived know what is playing.
	await expect(page.getByRole("listitem").getByRole("button")).toHaveAccessibleName(
		"Pause Alpine Vic",
	);
	await nav.getByRole("link", { name: "Photo" }).click();
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Photo");
	await page.goBack();
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Alpine Vic");

	const end = await page.evaluate(() => ({
		wall: performance.now(),
		audio: window.probe.audio.currentTime,
		paused: window.probe.audio.paused,
		events: window.probe.events,
	}));
	expect(end.paused).toBe(false);
	expect(end.events).toEqual([]);
	const lost = (end.wall - start.wall) / 1000 - (end.audio - start.audio);
	expect(Math.abs(lost)).toBeLessThan(0.25);

	// The bar still works after being moved between pages.
	await page.getByRole("region", { name: "Player" }).getByRole("button", { name: "Pause" }).click();
	expect(await page.evaluate(() => window.probe.audio.paused)).toBe(true);
});

test("a finished release is followed by the older one, and the oldest one stops", async ({
	page,
}) => {
	const player = page.getByRole("region", { name: "Player" });
	const next = player.getByRole("button", { name: "Next" });
	const skipToEnd = () =>
		page.evaluate(() => {
			window.probe.audio.currentTime = window.probe.audio.duration - 0.3;
		});

	await page.goto("/releases/alpine-vic/");
	await page.getByRole("listitem").getByRole("button", { name: "Play Alpine Vic" }).click();
	await waitForSound(page);
	await skipToEnd();
	await expect.poll(() => src(page)).toBe("/audio/test/sway-1.mp3");
	await waitForSound(page);
	await expect(next).toBeEnabled();

	await player.getByRole("link", { name: "Sway" }).click();
	await page.getByRole("button", { name: "Play Worlds Collapsed" }).click();
	await expect.poll(() => src(page)).toBe("/audio/test/sway-6.mp3");
	await waitForSound(page);
	await skipToEnd();
	await expect(player.getByRole("button", { name: "Play", exact: true })).toBeVisible();
	expect(await page.evaluate(() => window.probe.audio.paused)).toBe(true);
	expect(await src(page)).toBe("/audio/test/sway-6.mp3");
	await expect(next).toBeDisabled();
});

test("the next button is off when nothing follows", async ({ page }) => {
	await page.goto("/releases/");
	const player = page.getByRole("region", { name: "Player" });
	const next = player.getByRole("button", { name: "Next" });
	await expect(next).toBeDisabled();

	await page.getByRole("button", { name: "Shuffle all" }).click();
	for (let track = 1; track < 7; track++) await next.click();
	await expect(next).toBeDisabled();

	await player.getByRole("button", { name: "Repeat: off" }).click();
	await expect(next).toBeEnabled();
});

test("buttons that arrive with a later page share the one player", async ({ page }) => {
	const created: string[] = [];
	await page.exposeFunction("audioCreated", () => created.push("audio"));
	await page.addInitScript(() => {
		window.Audio = new Proxy(window.Audio, {
			construct(Probed, args) {
				(window as unknown as { audioCreated(): void }).audioCreated();
				return new Probed(...args);
			},
		});
	});

	// This page has no play buttons, so their script loads only after the link is followed.
	await page.goto("/photo/");
	await page.getByRole("navigation").getByRole("link", { name: "Releases" }).click();
	await page.getByRole("main").getByRole("link", { name: "Sway" }).click();
	await page.getByRole("button", { name: "Play Never Regret" }).click();
	await waitForSound(page);

	const player = page.getByRole("region", { name: "Player" });
	await expect(player.getByText("Never Regret")).toBeVisible();
	await player.getByRole("button", { name: "Pause" }).click();
	await expect(page.getByRole("button", { name: "Play Never Regret" })).toBeVisible();
	expect(created).toHaveLength(1);
});

test("a release published while the tab is open plays", async ({ page }) => {
	await page.goto("/");
	await page.getByRole("main").getByRole("button", { name: "Play Alpine Vic" }).click();
	await waitForSound(page);

	// From now on the site has Sway under another address, as if it had just been published.
	await page.route("**/releases/", async (route) => {
		const response = await route.fetch();
		const body = (await response.text())
			.replaceAll('"sway', '"brand-new')
			.replaceAll("Sway", "Brand New");
		await route.fulfill({ response, body });
	});
	await page.getByRole("navigation").getByRole("link", { name: "Releases" }).click();
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Releases");
	const player = page.getByRole("region", { name: "Player" });
	await expect(player.getByText("Alpine Vic").first()).toBeVisible();
	expect(await page.evaluate(() => window.probe.audio.paused)).toBe(false);

	await page.getByRole("main").getByRole("button", { name: "Play Brand New" }).click();
	await expect.poll(() => src(page)).toBe("/audio/test/sway-1.mp3");
	await expect(player.getByRole("link", { name: "Brand New" })).toBeVisible();
});

test("a track that failed to load plays after another press", async ({ page }) => {
	await page.route("**/sway-1.mp3", (route) => route.abort());
	await page.goto("/releases/sway/");
	await page.getByRole("button", { name: "Play Taste of Dust" }).click();
	const player = page.getByRole("region", { name: "Player" });
	await expect(player.getByText("This track could not be played.")).toBeVisible();

	await page.unroute("**/sway-1.mp3");
	await player.getByRole("button", { name: "Play", exact: true }).click();
	await waitForSound(page);
	await expect(player.getByText("This track could not be played.")).toBeHidden();
});

test("a drag that outlives its track does not move the next one", async ({ page }) => {
	await page.goto("/releases/sway/");
	await page.getByRole("button", { name: "Play Taste of Dust" }).click();
	await waitForSound(page);

	const slider = page.getByRole("slider", { name: "Position" });
	const box = await slider.boundingBox();
	if (!box) throw new Error("The slider is not on the page");
	const y = box.y + box.height / 2;
	await page.mouse.move(box.x + box.width * 0.5, y);
	await page.mouse.down();
	await page.mouse.move(box.x + box.width * 0.7, y);
	await page.evaluate(() => {
		window.probe.audio.currentTime = window.probe.audio.duration - 0.3;
	});
	await expect.poll(() => src(page)).toBe("/audio/test/sway-2.mp3");
	await page.mouse.move(box.x + box.width * 0.75, y);
	await page.mouse.up();
	await waitForSound(page);
	expect(await playhead(page)).toBeLessThan(5);

	// The next drag works as usual.
	await page.mouse.move(box.x + box.width * 0.5, y);
	await page.mouse.down();
	await page.mouse.up();
	await expect.poll(() => playhead(page)).toBeGreaterThan(8);
});

test("a release button starts its release while all music is shuffled", async ({ page }) => {
	await page.goto("/releases/");
	const player = page.getByRole("region", { name: "Player" });
	await page.getByRole("button", { name: "Shuffle all" }).click();
	// Alpine Vic has one track, so one of the first two is from Sway.
	if ((await src(page)).includes("alpine-vic")) {
		await player.getByRole("button", { name: "Next" }).click();
	}
	await expect.poll(() => src(page)).toContain("sway");

	await player.getByRole("button", { name: "Shuffle" }).click();
	const main = page.getByRole("main");
	await main.getByRole("button", { name: "Play Sway" }).click();
	await expect.poll(() => src(page)).toBe("/audio/test/sway-1.mp3");
	await expect(main.getByRole("button", { name: "Pause Sway" })).toBeVisible();
});

test("pages arrive as complete HTML", async ({ request }) => {
	const html = await (await request.get("/releases/sway/")).text();
	expect(html).toContain("The Places You Walk");
	expect(html).toContain("<title>Sway – Spring Winds</title>");
});
