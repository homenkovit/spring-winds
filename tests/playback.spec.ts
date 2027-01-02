import { expect, type Locator, type Page, test } from "@playwright/test";
import { catchAudio, jumpTo, playhead, src, waitForSound } from "./probe";

declare global {
	interface Window {
		lockScreen: Partial<Record<MediaSessionAction, MediaSessionActionHandler | null>>;
	}
}

test.beforeEach(({ page }) => catchAudio(page));

const paused = (page: Page) => page.evaluate(() => window.probe.audio.paused);
const jumpToEnd = (page: Page) =>
	page.evaluate(() => {
		window.probe.audio.currentTime = window.probe.audio.duration - 0.3;
	});

test("music goes on through links and the back button", async ({ page }) => {
	await page.goto("/");
	await page.getByRole("main").getByRole("button", { name: "Play Lone Star" }).click();
	await waitForSound(page);

	// A full page load would lose this probe, its event log and the clock reference.
	const start = await page.evaluate(() => {
		window.probe.events.length = 0;
		return { wall: performance.now(), audio: window.probe.audio.currentTime };
	});

	const nav = page.getByRole("navigation");
	await nav.getByRole("link", { name: "Releases" }).click();
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Releases");
	await page.getByRole("main").getByRole("link", { name: "Lone Star" }).click();
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Lone Star");
	await expect(
		page.getByRole("main").getByRole("listitem").getByRole("button").first(),
	).toHaveAccessibleName("Pause Lone Star");
	await nav.getByRole("link", { name: "Photo" }).click();
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Photo");
	await page.goBack();
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Lone Star");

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

	await page.getByRole("region", { name: "Player" }).getByRole("button", { name: "Pause" }).click();
	expect(await paused(page)).toBe(true);
});

test("music goes on when a link leads to another site", async ({ page, context }) => {
	await context.route(/bandcamp\.com|open\.spotify\.com/, (route) =>
		route.fulfill({ contentType: "text/html", body: "<h1>Another site</h1>" }),
	);
	await page.goto("/");
	await page.getByRole("main").getByRole("button", { name: "Play Lone Star" }).click();
	await waitForSound(page);

	const follow = async (link: Locator) => {
		const opened = context.waitForEvent("page", { timeout: 5000 });
		await link.click();
		await expect((await opened).getByRole("heading")).toHaveText("Another site");
		const before = await playhead(page);
		await expect.poll(() => playhead(page)).toBeGreaterThan(before + 0.3);
	};
	await follow(page.getByRole("link", { name: "Bandcamp" }));
	await page.getByRole("button", { name: "Open releases" }).click();
	await follow(page.getByRole("dialog").getByRole("link", { name: "Add to Spotify" }));
});

test("a finished release is followed by the older one, and the oldest one stops", async ({
	page,
}) => {
	const player = page.getByRole("region", { name: "Player" });
	const next = player.getByRole("button", { name: "Next" });

	await page.goto("/releases/lone-star/");
	await page.getByRole("listitem").getByRole("button", { name: "Play Lone Star" }).click();
	await waitForSound(page);
	await jumpToEnd(page);
	await expect.poll(() => src(page)).toBe("/audio/harbor-1.mp4");
	await waitForSound(page);
	await expect(next).toBeEnabled();

	await player.getByRole("button", { name: "Harbor Low Tide" }).click();
	await player.getByRole("link", { name: "Harbor" }).click();
	await page.getByRole("main").getByRole("button", { name: "Play Last Light" }).click();
	await expect.poll(() => src(page)).toBe("/audio/harbor-6.mp4");
	await waitForSound(page);
	await jumpToEnd(page);
	await expect(player.getByRole("button", { name: "Play", exact: true })).toBeVisible();
	expect(await paused(page)).toBe(true);
	expect(await src(page)).toBe("/audio/harbor-6.mp4");
	await expect(next).toBeDisabled();
});

test("the next button is off when nothing follows", async ({ page }) => {
	await page.goto("/releases/");
	const player = page.getByRole("region", { name: "Player" });
	const next = player.getByRole("button", { name: "Next" });

	await page.getByRole("button", { name: "Shuffle all" }).click();
	for (let track = 1; track < 7; track++) await next.click();
	await expect(next).toBeDisabled();

	await player.getByRole("button", { name: "Repeat: off" }).click();
	await expect(next).toBeEnabled();
});

test("the previous button restarts a song, and at its beginning leads to the one before", async ({
	page,
}) => {
	await page.goto("/releases/harbor/");
	await page.getByRole("button", { name: "Play Salt Wind" }).click();
	await waitForSound(page);
	await jumpTo(page, 6);
	await expect.poll(() => playhead(page)).toBeGreaterThan(6);
	const previous = page
		.getByRole("region", { name: "Player" })
		.getByRole("button", { name: "Previous" });
	await previous.click();
	expect(await src(page)).toBe("/audio/harbor-2.mp4");
	expect(await playhead(page)).toBeLessThan(3);
	await previous.click();
	await expect.poll(() => src(page)).toBe("/audio/harbor-1.mp4");
});

test("a song on repeat starts again when it ends", async ({ page }) => {
	await page.goto("/releases/harbor/");
	await page.getByRole("button", { name: "Play Low Tide" }).click();
	await waitForSound(page);
	const player = page.getByRole("region", { name: "Player" });
	await player.getByRole("button", { name: "Repeat: off" }).click();
	await player.getByRole("button", { name: "Repeat: all" }).click();
	await expect(player.getByRole("button", { name: "Repeat: one" })).toBeVisible();
	await jumpToEnd(page);
	await expect.poll(() => playhead(page)).toBeLessThan(5);
	await waitForSound(page);
	expect(await src(page)).toBe("/audio/harbor-1.mp4");
	expect(await paused(page)).toBe(false);
});

test("the volume slider changes the volume", async ({ page }) => {
	await page.goto("/");
	await page.getByRole("slider", { name: "Volume" }).fill("0.5");
	expect(await page.evaluate(() => window.probe.audio.volume)).toBe(0.5);
});

test("the volume is kept after a reload, without playing", async ({ page }) => {
	await page.goto("/");
	const slider = page.getByRole("slider", { name: "Volume" });
	const volume = () => page.evaluate(() => window.probe.audio.volume);
	for (const chosen of [0.3, 0]) {
		await slider.fill(String(chosen));
		await page.reload();
		await expect(slider).toHaveValue(String(chosen));
		expect(await volume()).toBe(chosen);
	}
});

test("without the volume slider the player opens loud, and the kept volume is not lost", async ({
	page,
}) => {
	const slider = page.getByRole("slider", { name: "Volume" });
	const volume = () => page.evaluate(() => window.probe.audio.volume);
	const wide = { width: 1280, height: 720 };
	const narrow = { width: 1000, height: 720 };
	await page.setViewportSize(wide);
	await page.goto("/");
	await slider.fill("0");

	await page.setViewportSize(narrow);
	await expect(slider).toBeHidden();
	expect(await volume()).toBe(0);
	await page.reload();
	await expect(page.locator("[data-title]")).toHaveText("Lone Star");
	expect(await volume()).toBe(1);

	await page.setViewportSize(wide);
	await expect(slider).toHaveValue("1");
	await page.reload();
	await expect(slider).toHaveValue("0");
	expect(await volume()).toBe(0);
});

test("a volume changed in another tab leaves the saved place alone", async ({ page, context }) => {
	await page.goto("/releases/harbor/");
	await page.getByRole("button", { name: "Play Low Tide" }).click();
	await waitForSound(page);
	const other = await context.newPage();
	await other.goto("/");
	await page.getByRole("button", { name: "Play Last Light" }).click();
	await expect.poll(async () => (await saved(page)).track).toBe("harbor/06-last-light");

	await other.getByRole("slider", { name: "Volume" }).fill("0.3");
	await other.reload();
	expect((await saved(page)).track).toBe("harbor/06-last-light");
});

test("a broken saved volume leaves the music loud", async ({ page }) => {
	await page.addInitScript(() => localStorage.setItem("player-volume", "7"));
	await page.goto("/");
	await expect(page.getByRole("slider", { name: "Volume" })).toHaveValue("1");
	expect(await page.evaluate(() => window.probe.audio.volume)).toBe(1);
});

test("a browser without Opus in MP4 plays the MP3", async ({ page }) => {
	await page.addInitScript(() => {
		HTMLMediaElement.prototype.canPlayType = () => "";
	});
	await page.goto("/");
	await page.getByRole("main").getByRole("button", { name: "Play Lone Star" }).click();
	await waitForSound(page);
	expect(await src(page)).toBe("/audio/lone-star.mp3");
});

test("the latest release waits in the player until something is chosen", async ({ page }) => {
	await page.goto("/photo/");
	const player = page.getByRole("region", { name: "Player" });
	await expect(player.locator("[data-title]")).toHaveText("Lone Star");
	expect(await paused(page)).toBe(true);

	await player.getByRole("button", { name: "Play", exact: true }).click();
	await waitForSound(page);
	expect(await src(page)).toBe("/audio/lone-star.mp4");
});

test("the chosen track loads after the page, but not when data is being saved", async ({
	page,
}) => {
	const requests: string[] = [];
	page.on("request", (request) => {
		if (request.url().includes("/audio/")) requests.push(new URL(request.url()).pathname);
	});
	await page.goto("/photo/");
	await expect.poll(() => page.evaluate(() => window.probe.audio.readyState)).toBe(4);
	expect(new Set(requests)).toEqual(new Set(["/audio/lone-star.mp4"]));
	const wait = await page.evaluate(() => {
		const [visit] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
		const file = performance.getEntriesByType("resource").find(({ name }) => name.endsWith(".mp4"));
		return file && file.startTime - visit.loadEventStart;
	});
	expect(wait).toBeGreaterThanOrEqual(0);

	requests.length = 0;
	await page.addInitScript(() => {
		Object.defineProperty(navigator, "connection", { value: { saveData: true } });
	});
	await page.reload();
	await page.waitForTimeout(500);
	expect(requests).toEqual([]);
	const player = page.getByRole("region", { name: "Player" });
	await player.getByRole("button", { name: "Play", exact: true }).click();
	await waitForSound(page);
});

test("a failure to load ahead is not shown, and Play tries again", async ({ page }) => {
	await page.route(/\.mp4$/, (route) => route.abort());
	await page.goto("/photo/");
	await expect.poll(() => page.evaluate(() => window.probe.audio.error !== null)).toBe(true);
	const player = page.getByRole("region", { name: "Player" });
	await expect(player.getByText("This track could not be played.")).toBeHidden();

	await page.unroute(/\.mp4$/);
	await player.getByRole("button", { name: "Play", exact: true }).click();
	await waitForSound(page);
});

test("the latest release replaces a saved track that is gone", async ({ page }) => {
	await page.addInitScript(() => {
		const queue = { source: ["gone/01-gone"], order: ["gone/01-gone"], index: 0, release: "gone" };
		const state = { queue, position: 7, shuffle: false, repeat: "all" };
		localStorage.setItem("player", JSON.stringify(state));
	});
	await page.goto("/photo/");
	const player = page.getByRole("region", { name: "Player" });
	await expect(player.locator("[data-title]")).toHaveText("Lone Star");
	await expect(player.getByRole("button", { name: "Repeat: all" })).toBeVisible();
	await expect(player.locator("[data-elapsed]")).toHaveText("0:00");
});

test("a release and the current queue can be shuffled", async ({ page }) => {
	// Moves the first of the shuffled tracks to the end.
	await page.addInitScript(() => {
		Math.random = () => 0;
	});
	await page.goto("/releases/harbor/");
	const player = page.getByRole("region", { name: "Player" });
	const shuffle = player.getByRole("button", { name: "Shuffle", exact: true });
	const next = player.getByRole("button", { name: "Next" });
	await page.getByRole("main").getByRole("button", { name: "Shuffle" }).click();
	await expect(shuffle).toHaveAttribute("aria-pressed", "true");
	await expect.poll(() => src(page)).toBe("/audio/harbor-2.mp4");

	await shuffle.click();
	await page.getByRole("button", { name: "Play Low Tide" }).click();
	await shuffle.click();
	await next.click();
	await expect.poll(() => src(page)).toBe("/audio/harbor-3.mp4");
	await shuffle.click();
	await next.click();
	await expect.poll(() => src(page)).toBe("/audio/harbor-4.mp4");
});

test("the lock screen shows the song and controls it", async ({ page }) => {
	await page.addInitScript(() => {
		window.lockScreen = {};
		navigator.mediaSession.setActionHandler = (action, handler) => {
			window.lockScreen[action] = handler;
		};
	});
	const press = (action: MediaSessionAction, seekTime?: number) =>
		page.evaluate(({ action, seekTime }) => window.lockScreen[action]?.({ action, seekTime }), {
			action,
			seekTime,
		});
	const shown = () => page.evaluate(() => navigator.mediaSession.metadata?.title);

	await page.goto("/releases/harbor/");
	// Safari on iPhone forgets the actions that were set before the music.
	await page.evaluate(() => {
		window.lockScreen = {};
	});
	await page.getByRole("button", { name: "Play Salt Wind" }).click();
	await waitForSound(page);
	expect(await shown()).toBe("Salt Wind");
	await press("pause");
	expect(await paused(page)).toBe(true);
	await press("play");
	expect(await paused(page)).toBe(false);
	await press("seekto", 10);
	await expect.poll(() => playhead(page)).toBeGreaterThanOrEqual(10);

	await press("nexttrack");
	await expect.poll(() => src(page)).toBe("/audio/harbor-3.mp4");
	await expect.poll(shown).toBe("Night Ferry");
	await press("previoustrack");
	await expect.poll(() => src(page)).toBe("/audio/harbor-2.mp4");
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
	await page.getByRole("main").getByRole("link", { name: "Harbor" }).click();
	await page.getByRole("button", { name: "Play Salt Wind" }).click();
	await waitForSound(page);

	const player = page.getByRole("region", { name: "Player" });
	await expect(player.getByText("Salt Wind")).toBeVisible();
	await player.getByRole("button", { name: "Pause" }).click();
	await expect(page.getByRole("button", { name: "Play Salt Wind" })).toBeVisible();
	expect(created).toHaveLength(1);
});

test("a release published while the tab is open plays", async ({ page, context }) => {
	await page.goto("/");
	await page.getByRole("main").getByRole("button", { name: "Play Lone Star" }).click();
	await waitForSound(page);

	// From now on the site has Harbor under another address, as if it had just been published.
	await context.route("**/releases/", async (route) => {
		const response = await route.fetch();
		const body = (await response.text())
			.replaceAll('"harbor', '"brand-new')
			.replaceAll("Harbor", "Brand New");
		await route.fulfill({ response, body });
	});
	await page.getByRole("navigation").getByRole("link", { name: "Releases" }).click();
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Releases");
	const player = page.getByRole("region", { name: "Player" });
	await expect(player.getByText("Lone Star").first()).toBeVisible();
	expect(await paused(page)).toBe(false);

	await page.getByRole("main").getByRole("button", { name: "Play Brand New" }).click();
	await expect.poll(() => src(page)).toBe("/audio/harbor-1.mp4");
	await expect(player.getByText("Brand New").first()).toBeVisible();
});

test("a track that failed to load plays after another press", async ({ page }) => {
	await page.route("**/harbor-1.mp4", (route) => route.abort());
	await page.goto("/releases/harbor/");
	await page.getByRole("button", { name: "Play Low Tide" }).click();
	const player = page.getByRole("region", { name: "Player" });
	await expect(player.getByText("This track could not be played.")).toBeVisible();

	await page.unroute("**/harbor-1.mp4");
	await player.getByRole("button", { name: "Play", exact: true }).click();
	await waitForSound(page);
	await expect(player.getByText("This track could not be played.")).toBeHidden();
});

test("a drag that outlives its track does not move the next one", async ({ page }) => {
	await page.goto("/releases/harbor/");
	await page.getByRole("button", { name: "Play Low Tide" }).click();
	await waitForSound(page);

	const slider = page.getByRole("slider", { name: "Position" });
	const box = await slider.boundingBox();
	if (!box) throw new Error("The slider is not on the page");
	const y = box.y + box.height / 2;
	await page.mouse.move(box.x + box.width * 0.5, y);
	await page.mouse.down();
	await page.mouse.move(box.x + box.width * 0.7, y);
	await jumpToEnd(page);
	await expect.poll(() => src(page)).toBe("/audio/harbor-2.mp4");
	await page.mouse.move(box.x + box.width * 0.75, y);
	await page.mouse.up();
	await waitForSound(page);
	expect(await playhead(page)).toBeLessThan(5);

	await page.mouse.move(box.x + box.width * 0.5, y);
	await page.mouse.down();
	await page.mouse.up();
	await expect.poll(() => playhead(page)).toBeGreaterThan(8);
});

test("a release button starts its release while all music is shuffled", async ({ page }) => {
	await page.goto("/releases/");
	const player = page.getByRole("region", { name: "Player" });
	await page.getByRole("button", { name: "Shuffle all" }).click();
	// Lone Star has one track, so one of the first two is from Harbor.
	if ((await src(page)).includes("lone-star")) {
		await player.getByRole("button", { name: "Next" }).click();
	}
	await expect.poll(() => src(page)).toContain("harbor");

	await player.getByRole("button", { name: "Shuffle" }).click();
	const main = page.getByRole("main");
	await main.getByRole("button", { name: "Play Harbor" }).click();
	await expect.poll(() => src(page)).toBe("/audio/harbor-1.mp4");
	await expect(main.getByRole("button", { name: "Pause Harbor" })).toBeVisible();
});

test("a reload keeps the track and the position, paused", async ({ page }) => {
	await page.goto("/releases/harbor/");
	await page.getByRole("button", { name: "Play Salt Wind" }).click();
	await waitForSound(page);
	const player = page.getByRole("region", { name: "Player" });
	await player.getByRole("button", { name: "Repeat: off" }).click();
	await jumpTo(page, 8);
	// The jump itself saves its place, so play on: only leaving the page saves the rest.
	await expect.poll(() => playhead(page)).toBeGreaterThan(10.2);

	await page.reload();
	await expect(player.getByText("Salt Wind")).toBeVisible();
	await expect(player.getByText(/^0:1[01]$/)).toBeVisible();
	await expect(player.getByRole("button", { name: "Repeat: all" })).toBeVisible();
	expect(await paused(page)).toBe(true);
	// Loading ahead must not lose the place.
	await expect.poll(() => page.evaluate(() => window.probe.audio.readyState)).toBe(4);
	expect(await playhead(page)).toBeGreaterThan(10);

	await page.reload();
	await player.getByRole("button", { name: "Play", exact: true }).click();
	await expect.poll(() => playhead(page)).toBeGreaterThan(10.3);
	expect(await playhead(page)).toBeLessThan(14);
	await player.getByRole("button", { name: "Next" }).click();
	await expect.poll(() => src(page)).toBe("/audio/harbor-3.mp4");
});

test("a tab that did not play leaves the saved place alone", async ({ page, context }) => {
	await page.goto("/releases/harbor/");
	await page.getByRole("button", { name: "Play Low Tide" }).click();
	await waitForSound(page);
	const other = await context.newPage();
	await other.goto("/");
	await expect(other.getByRole("region", { name: "Player" }).getByText("Low Tide")).toBeVisible();

	await page.getByRole("button", { name: "Play Last Light" }).click();
	await expect.poll(() => src(page)).toBe("/audio/harbor-6.mp4");
	await waitForSound(page);
	await page.close();
	await other.reload();
	await expect(other.getByRole("region", { name: "Player" }).getByText("Last Light")).toBeVisible();
});

const saved = (page: Page) =>
	page.evaluate(() => {
		const { queue, position, shuffle, repeat } = JSON.parse(localStorage.getItem("player") ?? "{}");
		return { track: queue?.order[queue.index], position, shuffle, repeat };
	});

test("another track after a reload plays from its beginning", async ({ page }) => {
	await page.goto("/releases/harbor/");
	const main = page.getByRole("main");
	await main.getByRole("button", { name: "Play Salt Wind" }).click();
	await waitForSound(page);
	await jumpTo(page, 12);
	await expect.poll(() => playhead(page)).toBeGreaterThan(12.2);
	await page.reload();
	await main.getByRole("button", { name: "Play Low Tide" }).click();
	await waitForSound(page);
	expect(await playhead(page)).toBeLessThan(8);
});

test("a paused tab does not replace what a later one saved", async ({ page, context }) => {
	await page.goto("/releases/harbor/");
	await page.getByRole("button", { name: "Play Low Tide" }).click();
	await waitForSound(page);
	const player = page.getByRole("region", { name: "Player" });
	await player.getByRole("button", { name: "Pause", exact: true }).click();
	await expect.poll(async () => (await saved(page)).track).toBe("harbor/01-low-tide");

	const later = await context.newPage();
	await later.goto("/releases/harbor/");
	await later.getByRole("main").getByRole("button", { name: "Play Last Light" }).click();
	await expect.poll(async () => (await saved(later)).track).toBe("harbor/06-last-light");
	await page.reload();
	expect((await saved(page)).track).toBe("harbor/06-last-light");
});

test("when the music is over, its beginning is saved and not its end", async ({ page }) => {
	await page.goto("/releases/harbor/");
	await page.getByRole("button", { name: "Play Last Light" }).click();
	await waitForSound(page);
	await page.evaluate(() => {
		const { audio } = window.probe;
		audio.currentTime = audio.duration - 0.5;
	});
	await expect.poll(() => paused(page)).toBe(true);
	await expect.poll(async () => (await saved(page)).position).toBe(0);
});

test("shuffle and repeat are kept without playing", async ({ page }) => {
	await page.goto("/releases/harbor/");
	await page.getByRole("button", { name: "Play Low Tide" }).click();
	await waitForSound(page);
	await page.reload();
	const player = page.getByRole("region", { name: "Player" });
	await player.getByRole("button", { name: "Repeat: off" }).click();
	await player.getByRole("button", { name: "Shuffle", exact: true }).click();
	await page.reload();
	await expect(player.getByRole("button", { name: "Repeat: all" })).toBeVisible();
	await expect(player.getByRole("button", { name: "Shuffle", exact: true })).toHaveAttribute(
		"aria-pressed",
		"true",
	);
});

test("the latest release is not saved as a choice with shuffle and repeat", async ({ page }) => {
	await page.goto("/photo/");
	const player = page.getByRole("region", { name: "Player" });
	await player.getByRole("button", { name: "Repeat: off" }).click();
	await page.reload();
	await expect(player.getByRole("button", { name: "Repeat: all" })).toBeVisible();
	expect(await saved(page)).toEqual({
		track: undefined,
		position: 0,
		shuffle: false,
		repeat: "all",
	});
});

test("a tab where nothing was chosen keeps the choice of another one", async ({
	page,
	context,
}) => {
	await page.goto("/photo/");
	const other = await context.newPage();
	await other.goto("/releases/harbor/");
	await other.getByRole("main").getByRole("button", { name: "Play Last Light" }).click();
	await expect.poll(async () => (await saved(other)).track).toBe("harbor/06-last-light");
	await other.close();

	const player = page.getByRole("region", { name: "Player" });
	await player.getByRole("button", { name: "Repeat: off" }).click();
	await page.reload();
	await expect(player.locator("[data-title]")).toHaveText("Last Light");
	await expect(player.getByRole("button", { name: "Repeat: all" })).toBeVisible();
});

test("broken saved data does not break the player", async ({ page }) => {
	const errors: Error[] = [];
	page.on("pageerror", (error) => errors.push(error));
	await page.addInitScript(() => localStorage.setItem("player", '{"queue":{}}'));
	await page.goto("/");
	await page.getByRole("main").getByRole("button", { name: "Play Lone Star" }).click();
	await waitForSound(page);
	expect(errors).toEqual([]);
});

test("pages arrive as complete HTML", async ({ request }) => {
	const html = await (await request.get("/releases/harbor/")).text();
	expect(html).toContain("Old Pier");
	expect(html).toContain("<title>Harbor – Spring Winds</title>");
	expect(html).toContain("The boards remember\n  every step\n\nWave number 1\n");
});
