import { expect, type Locator, type Page, test } from "@playwright/test";
import { finger } from "./finger";
import { catchAudio, jumpTo, playhead } from "./probe";

const player = (page: Page) => page.getByRole("region", { name: "Player" });

const atRest = (page: Page) =>
	expect(page.locator("html:not([data-player-motion])")).toHaveCount(1);

/** Until a list stops coasting, a new touch scrolls it, and the page cannot prevent that. */
const stopsCoasting = (list: Locator) =>
	list.evaluate(async (element) => {
		let top: number;
		do {
			top = element.scrollTop;
			await new Promise((resolve) => setTimeout(resolve, 100));
		} while (element.scrollTop !== top);
	});

const centre = (line: Locator) =>
	line.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));

/** Opens the list of formats and downloads one of them. */
async function download(scope: Locator, button: string, format: string) {
	await scope.getByRole("button", { name: button }).click();
	const started = scope.page().waitForEvent("download");
	await scope.getByRole("link", { name: format }).click();
	const file = await started;
	return { name: file.suggestedFilename(), path: new URL(file.url()).pathname };
}

async function playLoneStar(page: Page) {
	await page.goto("/");
	await page.getByRole("main").getByRole("button", { name: "Play Lone Star" }).click();
	await expect(player(page).getByRole("button", { name: "Pause", exact: true })).toBeVisible();
}

test("the releases window plays music, leaves the bar working and closes on navigation", async ({
	page,
}) => {
	await playLoneStar(page);
	const open = player(page).getByRole("button", { name: "Open releases" });
	await open.click();
	const releases = page.getByRole("dialog", { name: "Releases" });
	await expect(releases.getByRole("article")).toHaveCount(2);
	await expect(page.locator("main")).toHaveJSProperty("inert", true);

	const icons = (name: string) => releases.getByRole("button", { name }).first().locator("svg");
	await expect(icons("Pause Lone Star").last()).toBeVisible();
	await expect(icons("Play Harbor").first()).toBeVisible();
	await expect(icons("Play Harbor").last()).toBeHidden();

	await releases.getByRole("button", { name: "Play Salt Wind" }).click();
	await expect(player(page).locator("[data-now]")).toContainText("Salt Wind");
	await player(page).getByRole("button", { name: "Pause", exact: true }).click();
	await expect(releases.getByRole("button", { name: "Play Salt Wind" })).toBeVisible();

	await releases.getByRole("button", { name: "Play Salt Wind" }).click();
	await page.keyboard.press("Escape");
	await expect(releases).toBeHidden();
	await expect(open).toBeFocused();
	await expect(page.locator("main")).toHaveJSProperty("inert", false);

	await open.click();
	await releases.getByRole("link", { name: "Harbor" }).click();
	await expect(releases.getByRole("article")).toHaveCount(1);
	await expect(page).toHaveURL("/");
	await releases.getByRole("link", { name: "Harbor" }).click();
	await expect(page.locator("main h1")).toHaveText("Harbor");
	await expect(releases).toBeHidden();
	await expect(page.locator("main")).toHaveJSProperty("inert", false);
});

test("the releases window switches between a list and tiles", async ({ page }) => {
	await playLoneStar(page);
	const open = player(page).getByRole("button", { name: "Open releases" });
	await open.click();
	const releases = page.getByRole("dialog", { name: "Releases" });
	const song = releases.getByRole("button", { name: "Play Salt Wind" });
	await expect(song).toBeVisible();

	const single = releases.getByRole("article").filter({ hasText: "Lone Star" });
	await expect(single.getByRole("button", { name: "Shuffle" })).toHaveCount(0);
	await expect(single.getByRole("button", { name: "Download" })).toHaveCount(1);

	await releases.getByRole("button", { name: "Tiles" }).click();
	await expect(song).toBeHidden();
	await expect(single.getByRole("button", { name: "Download Lone Star" })).toHaveCount(1);
	await expect(releases.getByRole("button", { name: "Shuffle Harbor" })).toBeVisible();
	const [first, second] = await Promise.all(
		["Lone Star", "Harbor"].map((name) =>
			releases.getByRole("article").filter({ hasText: name }).boundingBox(),
		),
	);
	expect(first?.y).toBe(second?.y);

	await releases.getByRole("button", { name: "Play Harbor" }).click();
	await page.keyboard.press("Escape");
	await open.click();
	await expect(song).toBeHidden();
	await expect(releases.getByRole("button", { name: "Tiles" })).toHaveAttribute(
		"aria-pressed",
		"true",
	);
	await player(page).locator("[data-now]").click();
	await expect(song).toBeVisible();
	await expect(releases.getByRole("button", { name: "Tiles" })).toBeHidden();
});

test("in a low wide window the bar is lower and nothing in it overlaps", async ({ page }) => {
	await page.setViewportSize({ width: 1100, height: 749 });
	await playLoneStar(page);
	const bar = player(page).locator("[data-bar]");
	const height = () => bar.evaluate((element) => element.getBoundingClientRect().height);
	expect(await height()).toBe(96);

	const open = player(page).getByRole("button", { name: "Open releases" });
	const label = open.getByText("Open releases");
	await expect(label).toHaveCSS("opacity", "0");
	await open.hover();
	await expect(label).toHaveCSS("opacity", "1");
	const volume = await player(page).getByRole("slider", { name: "Volume" }).boundingBox();
	const button = await open.boundingBox();
	expect((volume?.x ?? 0) + (volume?.width ?? 0)).toBeLessThanOrEqual(button?.x ?? 0);
	await open.click();
	await expect(page.getByRole("dialog", { name: "Releases" })).toBeVisible();

	await page.setViewportSize({ width: 1100, height: 800 });
	expect(await height()).toBe(124);
	await expect(label).toHaveCSS("opacity", "1");
});

test("a release opens from the list and leads back to the same place", async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 500 });
	await playLoneStar(page);
	await player(page).getByRole("button", { name: "Open releases" }).click();
	const releases = page.getByRole("dialog", { name: "Releases" });
	await releases.getByRole("button", { name: "Tiles" }).click();
	await atRest(page);
	const link = releases.getByRole("link", { name: "Harbor" });
	await link.scrollIntoViewIfNeeded();
	const top = () => releases.evaluate((dialog) => dialog.scrollTop);
	const before = await top();
	expect(before).toBeGreaterThan(0);

	await link.click();
	await expect(releases.getByRole("button", { name: "Play Salt Wind" })).toBeVisible();
	const back = releases.getByRole("button", { name: "Back to releases" });
	await expect(back).toBeFocused();
	expect(await top()).toBe(0);
	await back.click();
	await expect(releases.getByRole("article")).toHaveCount(2);
	await expect(link).toBeFocused();
	expect(await top()).toBe(before);
	await expect(back).toBeHidden();

	const newTab = page.context().waitForEvent("page");
	await link.click({ modifiers: ["ControlOrMeta"] });
	expect(new URL((await newTab).url()).pathname).toBe("/releases/harbor/");
	await expect(releases.getByRole("article")).toHaveCount(2);
});

test("a click anywhere on a cover plays the release", async ({ page }) => {
	await playLoneStar(page);
	await player(page).getByRole("button", { name: "Open releases" }).click();
	const releases = page.getByRole("dialog", { name: "Releases" });
	const cover = releases.getByRole("article").filter({ hasText: "Harbor" }).locator("img");
	await atRest(page);
	await cover.scrollIntoViewIfNeeded();
	const box = await cover.boundingBox();
	if (!box) throw new Error("The cover is not on the screen.");
	// Hovering must not take the area away from under the pointer.
	await page.mouse.move(box.x + 20, box.y + 20);
	await page.waitForTimeout(300);
	await page.mouse.down();
	await page.mouse.up();
	await expect(player(page).locator("[data-now]")).toContainText("Low Tide");
});

test("lyrics follow the song", async ({ page }) => {
	await playLoneStar(page);
	const button = player(page).getByRole("button", { name: "Lyrics" });
	await button.click();
	const lyrics = page.getByRole("dialog", { name: "Lyrics" });
	await expect(lyrics.getByText("Second verse")).toBeVisible();

	await player(page).getByRole("button", { name: "Next" }).click();
	await expect(lyrics.getByText("There are no lyrics for this song.")).toBeVisible();
	await expect(lyrics.getByText("Second verse")).toBeHidden();
	await lyrics.getByRole("button", { name: "Close" }).click();
	await expect(lyrics).toBeHidden();
	await expect(button).toBeDisabled();
});

test("keys scroll the releases right after they open, and Tab leads to their first button", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1280, height: 500 });
	await page.goto("/");
	await player(page).getByRole("button", { name: "Open releases" }).click();
	const releases = page.getByRole("dialog", { name: "Releases" });
	await expect(releases).toBeVisible();
	await page.keyboard.press("ArrowDown");
	await expect.poll(() => releases.evaluate((dialog) => dialog.scrollTop)).toBeGreaterThan(0);
	await page.keyboard.press("Tab");
	await expect(releases.locator("[data-releases-header] button").first()).toBeFocused();
});

test("keys still scroll the lyrics after a click in the bar", async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 500 });
	await playLoneStar(page);
	await player(page).getByRole("button", { name: "Lyrics" }).click();
	const lyrics = page.getByRole("dialog", { name: "Lyrics" });
	await expect(lyrics).toContainText("First line");
	const scrolled = () => lyrics.evaluate((dialog) => dialog.scrollTop);
	const pause = player(page).getByRole("button", { name: "Pause", exact: true });
	const position = player(page).getByRole("slider", { name: "Position" });
	for (const control of [pause, position]) {
		await lyrics.evaluate((dialog) => dialog.scrollTo(0, 0));
		const box = await control.boundingBox();
		if (!box) throw new Error("The bar has no such control.");
		await page.mouse.click(box.x + 8, box.y + box.height / 2);
		await page.keyboard.press("ArrowDown");
		await expect.poll(scrolled).toBeGreaterThan(20);
		await stopsCoasting(lyrics);
		await page.keyboard.press("ArrowUp");
		await expect.poll(scrolled).toBeLessThan(5);
	}
});

test("the lyrics move with the song until the visitor scrolls", async ({ page }) => {
	await catchAudio(page);
	await page.setViewportSize({ width: 1280, height: 500 });
	await playLoneStar(page);
	await player(page).getByRole("button", { name: "Pause", exact: true }).click();
	await jumpTo(page, 6);
	await player(page).getByRole("button", { name: "Lyrics" }).click();
	const lyrics = page.getByRole("dialog", { name: "Lyrics" });
	const current = lyrics.locator("[aria-current]");
	await expect(current).toHaveText("Second line");
	await expect(lyrics).not.toContainText("[00:");

	const scrolled = () => lyrics.evaluate((dialog) => dialog.scrollTop);
	const back = lyrics.getByRole("button", { name: "Back to current line" });
	await jumpTo(page, 16);
	await expect(current).toHaveText("Second verse");
	await expect.poll(scrolled).toBeGreaterThan(0);
	await stopsCoasting(lyrics);
	// A slow computer may not have finished the smooth scroll.
	await centre(current);
	const following = await scrolled();
	await expect(back).toBeHidden();

	// Not hover(): it may scroll by itself while the window is still opening.
	await page.mouse.move(640, 200);
	await page.mouse.wheel(0, -1000);
	await expect.poll(scrolled).toBe(0);
	await expect(back).toBeInViewport();
	const bar = await player(page).locator("[data-bar]").boundingBox();
	const button = await back.boundingBox();
	expect((bar?.y ?? 0) - (button?.y ?? 0) - (button?.height ?? 0)).toBeCloseTo(16, 0);
	await jumpTo(page, 6);
	await expect(current).toHaveText("Second line");
	await jumpTo(page, 16);
	await expect(current).toHaveText("Second verse");
	expect(await scrolled()).toBe(0);
	await back.click();
	await expect(back).toBeHidden();
	await expect.poll(scrolled).toBeCloseTo(following, 0);

	await jumpTo(page, 6);
	await expect(current).toHaveText("Second line");
	await jumpTo(page, 16);
	await expect.poll(scrolled).toBeGreaterThan(5);
	await page.mouse.wheel(0, -1000);
	await expect(back).toBeVisible();
	await expect.poll(scrolled).toBe(0);
	await lyrics.getByText("First line").click();
	await expect(current).toHaveText("First line");
	expect(await playhead(page)).toBe(2);
	await expect(back).toBeHidden();
});

test("the lyrics follow again from the keyboard, a pressed line and a new window size", async ({
	page,
}) => {
	await catchAudio(page);
	await page.setViewportSize({ width: 1280, height: 500 });
	await playLoneStar(page);
	await player(page).getByRole("button", { name: "Pause", exact: true }).click();
	await jumpTo(page, 16);
	await player(page).getByRole("button", { name: "Lyrics" }).click();
	const lyrics = page.getByRole("dialog", { name: "Lyrics" });
	const back = lyrics.getByRole("button", { name: "Back to current line" });
	const current = lyrics.locator("[aria-current]");
	await expect(current).toHaveText("Second verse");
	await stopsCoasting(lyrics);
	await centre(current);
	const scrolled = () => lyrics.evaluate((dialog) => dialog.scrollTop);
	const following = await scrolled();
	expect(following).toBeGreaterThan(0);

	// Nothing to scroll sideways, so the song keeps leading.
	await page.mouse.move(640, 200);
	await page.mouse.wheel(200, 0);
	await page.waitForTimeout(300);
	await expect(back).toBeHidden();

	await page.keyboard.press("ArrowUp");
	await expect(back).toBeVisible();
	await back.press("Enter");
	await expect(back).toBeHidden();
	await expect.poll(scrolled).toBeCloseTo(following, 0);
	await page.keyboard.press("ArrowUp");
	await expect(back).toBeVisible();

	await current.click();
	await expect(back).toBeHidden();
	await expect.poll(scrolled).toBeCloseTo(following, 0);

	const middle = () =>
		current.evaluate((line) => {
			const { top, height } = line.getBoundingClientRect();
			return Math.abs(top + height / 2 - innerHeight / 2);
		});
	await page.setViewportSize({ width: 500, height: 420 });
	await expect.poll(middle).toBeLessThan(80);
	await expect(back).toBeHidden();

	const { width } = await lyrics.evaluate((dialog) => dialog.getBoundingClientRect());
	await page.mouse.click(width - 4, 200);
	await expect(back).toBeVisible();
});

test("a late answer does not replace the lyrics that were opened again", async ({
	page,
	context,
}) => {
	await playLoneStar(page);
	const held: (() => void)[] = [];
	await context.route("**/*.txt", async (route) => {
		if (held.length > 0) return route.continue();
		await new Promise<void>((resolve) => held.push(resolve));
		await route.abort();
	});
	const button = player(page).getByRole("button", { name: "Lyrics" });
	const lyrics = page.getByRole("dialog", { name: "Lyrics" });
	await button.click();
	await expect.poll(() => held.length).toBe(1);
	await button.click();
	await expect(lyrics).toBeHidden();
	await button.click();
	await expect(lyrics).toContainText("First line");
	const failed = context.waitForEvent("requestfailed");
	held[0]();
	await failed;
	await page.waitForTimeout(100);
	await expect(lyrics).toContainText("First line");
});

test("dots fill a long pause while the music plays", async ({ page }) => {
	await catchAudio(page);
	await playLoneStar(page);
	await jumpTo(page, 12);
	await player(page).getByRole("button", { name: "Lyrics" }).click();
	const lyrics = page.getByRole("dialog", { name: "Lyrics" });
	const dots = lyrics.locator("[aria-current] > span");
	await expect(dots).toHaveCSS("opacity", "1");
	await expect(dots.locator("i").first()).toHaveCSS("opacity", "1");
	await expect(dots.locator("i").last()).toHaveCSS("opacity", "0.3");
	await expect(lyrics).not.toContainText("[00:");

	await player(page).getByRole("button", { name: "Pause", exact: true }).click();
	await expect(dots).toHaveCSS("opacity", "0");
	await jumpTo(page, 16);
	await expect(lyrics.locator("[aria-current]")).toHaveText("Second verse");
});

test("the screen stays on while the lyrics are open and the music plays", async ({ page }) => {
	await page.addInitScript(() => {
		const { wakeLock } = navigator;
		const request = wakeLock.request.bind(wakeLock);
		wakeLock.request = async (type) => {
			const lock = await request(type);
			document.documentElement.dataset.screenLock = "held";
			lock.addEventListener("release", () => {
				document.documentElement.dataset.screenLock = "released";
			});
			return lock;
		};
	});
	await playLoneStar(page);
	const lock = (state: string) => page.locator(`html[data-screen-lock="${state}"]`);
	await expect(page.locator("html[data-screen-lock]")).toHaveCount(0);
	const button = player(page).getByRole("button", { name: "Lyrics" });
	await button.click();
	await expect(lock("held")).toHaveCount(1);
	await player(page).getByRole("button", { name: "Pause", exact: true }).click();
	await expect(lock("released")).toHaveCount(1);
	await player(page).getByRole("button", { name: "Play", exact: true }).click();
	await expect(lock("held")).toHaveCount(1);
	await button.click();
	await expect(lock("released")).toHaveCount(1);
});

test("lyrics open under any song in the releases window, also after a failure", async ({
	page,
	context,
}) => {
	// The page behind has the same songs and must keep its own texts closed.
	await page.goto("/releases/");
	await player(page).getByRole("button", { name: "Open releases" }).click();
	const releases = page.getByRole("dialog", { name: "Releases" });
	const button = releases.getByRole("button", { name: "Lyrics of Old Pier" });
	// Without a network the saved copy would answer.
	await context.route("**/lyrics/**", (route) => route.fulfill({ status: 500 }));
	await button.click();
	await expect(releases.getByText("The lyrics could not be loaded.")).toBeVisible();
	await button.click();
	await context.unroute("**/lyrics/**");
	await button.click();
	const text = releases.getByText("The boards remember");
	await expect(text).toBeVisible();
	await expect(page.getByRole("main").getByText("The boards remember")).toBeHidden();

	await text.hover();
	await page.mouse.wheel(0, 900);
	await expect(text).toBeInViewport();
	await expect(button).toBeInViewport();
	await button.click();
	await expect(text).toBeHidden();
	await expect(button).toBeInViewport();

	await releases.getByRole("link", { name: "Lone Star" }).click();
	await releases.getByRole("button", { name: "Lyrics of Lone Star" }).click();
	await expect(releases.getByText("Second verse")).toBeVisible();
});

test("back in the list the release is where it was, also after lyrics above it", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1280, height: 850 });
	await page.goto("/photo/");
	await player(page).getByRole("button", { name: "Open releases" }).click();
	const releases = page.getByRole("dialog", { name: "Releases" });
	await releases.getByRole("button", { name: "Lyrics of Lone Star" }).click();
	await expect(releases.getByText("Second verse")).toBeVisible();
	const link = releases.getByRole("link", { name: "Harbor" });
	const top = () => link.evaluate((element) => element.getBoundingClientRect().top);
	await releases.evaluate((dialog, by) => dialog.scrollBy(0, by), (await top()) - 300);
	expect(await top()).toBeCloseTo(300, 0);
	await link.click();
	await releases.getByRole("button", { name: "Back to releases" }).click();
	await expect(link).toBeFocused();
	expect(await top()).toBeCloseTo(300, 0);
});

test("on a phone on its side the row of an open song leaves room for the lyrics", async ({
	page,
}) => {
	await page.setViewportSize({ width: 740, height: 340 });
	await page.goto("/releases/harbor/");
	const button = page.getByRole("main").getByRole("button", { name: "Lyrics of Old Pier" });
	await button.click();
	await page.getByText("The boards remember").hover();
	await page.mouse.wheel(0, 600);
	await expect(button).not.toBeInViewport();
});

test("the current song downloads in every format without stopping", async ({ page }) => {
	await playLoneStar(page);
	for (const format of ["mp3", "flac", "wav"]) {
		expect(await download(player(page), "Download Lone Star", format)).toEqual({
			name: `Spring Winds - Lone Star.${format}`,
			path: `/audio/lone-star.${format}`,
		});
		await expect(player(page).getByRole("link", { name: format })).toBeHidden();
	}
	await expect(player(page).getByRole("button", { name: "Pause", exact: true })).toBeVisible();
});

test("a song downloads in every format from its row in the list", async ({ page }) => {
	await playLoneStar(page);
	await player(page).getByRole("button", { name: "Open releases" }).click();
	const releases = page.getByRole("dialog", { name: "Releases" });
	for (const format of ["mp3", "flac", "wav"]) {
		expect(await download(releases, "Download Salt Wind", format)).toEqual({
			name: `Spring Winds - Salt Wind.${format}`,
			path: `/audio/harbor-2.${format}`,
		});
	}
});

test("a press acts once after the page has changed", async ({ page }) => {
	await page.goto("/");
	await page.getByRole("navigation").getByRole("link", { name: "Photo" }).click();
	await expect(page.locator("main h1")).toHaveText("Photo");
	const releases = page.locator('dialog[data-window="releases"]');
	// Handlers left from the page before would open the window, close it and open it again.
	await releases.evaluate((dialog) => {
		dialog.addEventListener("close", () => dialog.setAttribute("data-was-closed", ""));
	});
	await player(page).getByRole("button", { name: "Open releases" }).click();
	await atRest(page);
	await expect(releases).toBeVisible();
	await expect(releases).not.toHaveAttribute("data-was-closed");
});

for (const width of [320, 375, 1280]) {
	test(`the menu of formats lines up with its icon and stays on a screen of ${width}px`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 700 });
		await page.goto("/releases/harbor/");
		const right = (locator: Locator) =>
			locator.evaluate((element) => Math.round(element.getBoundingClientRect().right));
		const main = page.getByRole("main").locator("download-button");
		const shown =
			width < 1280
				? main
				: page.locator("main download-button, site-player [data-track-extras] download-button");
		for (const button of (await shown.all()).slice(0, 3)) {
			await button.getByRole("button").click();
			const menu = button.locator("[popover]");
			await expect(menu).toBeInViewport({ ratio: 1 });
			expect(await right(menu)).toBe(await right(button.locator("svg")));
			await page.keyboard.press("Escape");
		}
	});
}

test("a whole release downloads from the list and from a tile", async ({ page }) => {
	await playLoneStar(page);
	await player(page).getByRole("button", { name: "Open releases" }).click();
	const releases = page.getByRole("dialog", { name: "Releases" });
	for (const [view, format] of [
		["List", "mp3"],
		["Tiles", "flac"],
	]) {
		await releases.getByRole("button", { name: view, exact: true }).click();
		expect(await download(releases, "Download release Harbor", format)).toEqual({
			name: `Spring Winds - Harbor (${format.toUpperCase()}).zip`,
			path: `/audio/harbor-${format}.zip`,
		});
	}
	await expect(player(page).getByRole("button", { name: "Pause", exact: true })).toBeVisible();
});

test.describe("on a phone", () => {
	test.use({ viewport: { width: 375, height: 740 } });

	test("the bar opens to the full screen and back", async ({ page }) => {
		await playLoneStar(page);
		const next = player(page).getByRole("button", { name: "Next" });
		await expect(next).toBeHidden();

		await player(page).locator("[data-now]").click();
		await expect(next).toBeVisible();
		await expect(page.locator("main")).toHaveJSProperty("inert", true);

		await player(page).getByRole("button", { name: "Lyrics" }).click();
		await expect(next).toBeHidden();
		await page
			.getByRole("dialog", { name: "Lyrics" })
			.getByRole("button", { name: "Close" })
			.click();
		await expect(next).toBeHidden();

		await player(page).locator("[data-now]").click();

		await player(page).getByRole("button", { name: "Back to the page" }).click();
		await expect(next).toBeHidden();
		await expect(page.locator("main")).toHaveJSProperty("inert", false);
	});

	test("a release opened from the player leads to all releases", async ({ page }) => {
		await playLoneStar(page);
		await player(page).locator("[data-now]").click();
		await player(page).locator("[data-now]").click();
		const releases = page.getByRole("dialog", { name: "Releases" });
		await expect(releases.getByRole("article")).toHaveCount(1);
		await expect(releases.getByRole("button", { name: "Back to releases" })).toBeHidden();
		await releases.getByRole("button", { name: "Open releases" }).click();
		await expect(releases.getByRole("article")).toHaveCount(2);
		await expect(releases.getByRole("heading", { name: "Releases" })).toBeInViewport();
	});

	test("the song's screen leads to all releases, as tiles until the visitor chooses", async ({
		page,
	}) => {
		await playLoneStar(page);
		await player(page).locator("[data-now]").click();
		const open = player(page).getByRole("button", { name: "Open releases" });
		await open.click();
		const releases = page.getByRole("dialog", { name: "Releases" });
		const song = releases.getByRole("button", { name: "Play Salt Wind" });
		await expect(releases.getByRole("article")).toHaveCount(2);
		await expect(song).toBeHidden();
		await releases.getByRole("button", { name: "List", exact: true }).click();
		await expect(song).toBeVisible();

		await page.reload();
		await player(page).locator("[data-now]").click();
		await open.click();
		await expect(song).toBeVisible();
	});

	test("releases take the place of the song, and the bar leads back to it", async ({ page }) => {
		await playLoneStar(page);
		const now = player(page).locator("[data-now]");
		const next = player(page).getByRole("button", { name: "Next" });
		const releases = page.getByRole("dialog", { name: "Releases" });
		await now.click();
		await player(page).getByRole("button", { name: "Open releases" }).click();
		await expect(releases).toBeVisible();
		await now.click();
		await expect(releases).toBeHidden();
		await expect(next).toBeVisible();

		for (const close of ["button", "Escape"]) {
			await player(page).getByRole("button", { name: "Open releases" }).click();
			if (close === "Escape") await page.keyboard.press("Escape");
			else await releases.getByRole("button", { name: "Close" }).click();
			await expect(releases).toBeHidden();
			await expect(next).toBeHidden();
			await expect(page.locator("main")).toHaveJSProperty("inert", false);
			await expect(now).toBeFocused();
			await now.click();
		}

		await player(page).getByRole("button", { name: "Lyrics" }).click();
		await now.click();
		await expect(page.getByRole("dialog", { name: "Lyrics" })).toBeHidden();
		await expect(next).toBeVisible();
	});

	// Safari on iPhone shows what is behind the player under its address bar.
	test("the page behind the open player is empty", async ({ page }) => {
		await playLoneStar(page);
		const main = page.locator("main");
		const background = () =>
			page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
		const usual = await background();
		await player(page).locator("[data-now]").click();
		await player(page)
			.getByRole("button", { name: /^Download/ })
			.click();
		await page.keyboard.press("Escape");
		await expect(main).toBeHidden();
		expect(await background()).toBe("rgb(22, 0, 33)");
		await player(page).getByRole("button", { name: "Open releases" }).click();
		await expect(main).toBeHidden();
		expect(await background()).toBe("rgb(22, 0, 33)");
		await page.keyboard.press("Escape");
		await expect(main).toBeVisible();
		expect(await background()).toBe(usual);
	});

	// Safari on iPhone takes the color from a fixed element at the bottom that is as wide as the
	// screen, more than 10px high, and lower than the screen.
	test("the player colors the strip under the address bar", async ({ page }) => {
		await playLoneStar(page);
		const edge = player(page).locator("[data-edge]");
		const bar = player(page).locator("[data-bar]");
		const layer = (element: typeof edge) =>
			element.evaluate((e) => Number(getComputedStyle(e).zIndex));
		const color = (element: typeof edge) =>
			element.evaluate((e) => getComputedStyle(e).backgroundColor);
		const signal = () => edge.evaluate((e) => getComputedStyle(e, "::after").content);
		// Safari keeps the color during a transition only if the edge stays, and looks at it again
		// only when a fixed element appears. So the signal has to come at the end.
		const staysAndSignals = async () => {
			await expect(page.locator("html")).toHaveAttribute("data-player-motion", /song/);
			await expect(edge).toHaveCSS("display", "block");
			expect(await signal()).toBe("none");
			await atRest(page);
			expect(await signal()).toBe('""');
			expect(await edge.boundingBox()).toEqual({ x: 0, y: 728, width: 375, height: 12 });
		};

		await expect(edge).toBeVisible();
		await player(page).locator("[data-now]").click();
		await staysAndSignals();
		expect(await layer(edge)).toBeGreaterThan(await layer(bar));
		expect(await color(edge)).toBe("rgb(30, 16, 41)");

		await player(page).getByRole("button", { name: "Back to the page" }).click();
		await staysAndSignals();
		expect(await layer(edge)).toBeLessThan(await layer(bar));
		expect(await color(bar)).toBe("rgb(22, 0, 33)");
	});

	test("releases scroll under the strip at the top, with shadows at the edges", async ({
		page,
	}) => {
		await playLoneStar(page);
		await player(page).locator("[data-now]").click();
		await player(page).getByRole("button", { name: "Open releases" }).click();
		await atRest(page);
		const releases = page.getByRole("dialog", { name: "Releases" });
		const strip = releases.getByRole("button", { name: "Close" });
		const bar = player(page).locator("[data-bar]");
		const shadow = (element: typeof strip) =>
			element.evaluate((e) => getComputedStyle(e).boxShadow.includes("rgba(0, 0, 0, 0.5)"));
		await expect.poll(() => shadow(strip)).toBe(false);
		await expect.poll(() => shadow(bar)).toBe(true);

		await releases.evaluate((dialog) => dialog.scrollTo(0, 246));
		await expect.poll(() => shadow(strip)).toBe(true);
		for (const x of [30, 187, 345]) {
			const covers = await strip.evaluate(
				(element, x) => element.contains(document.elementFromPoint(x, 30)),
				x,
			);
			expect(covers).toBe(true);
		}

		await releases.evaluate((dialog) => dialog.scrollTo(0, dialog.scrollHeight));
		await expect.poll(() => shadow(bar)).toBe(false);
	});

	test("focus that moves by itself is outlined after a key, not after a tap", async ({ page }) => {
		// As in Safari, where a tap does not focus a button.
		await page.addInitScript(() =>
			document.addEventListener("mousedown", (event) => event.preventDefault()),
		);
		await playLoneStar(page);
		const now = player(page).locator("[data-now]");
		const outline = () =>
			page.evaluate(() => {
				const focused = document.activeElement;
				return focused?.matches("site-player :focus-visible")
					? getComputedStyle(focused).outlineStyle
					: "not focused";
			});
		await now.focus();
		await page.keyboard.press("Enter");
		await atRest(page);
		expect(await outline()).toBe("solid");
		await page.keyboard.press("Escape");
		await atRest(page);
		expect(await outline()).toBe("solid");

		await now.click();
		await atRest(page);
		expect(await outline()).toBe("none");
		await now.click();
		await atRest(page);
		const releases = page.getByRole("dialog", { name: "Releases" });
		await expect(releases).toBeVisible();
		expect(await outline()).toBe("none");
		await releases.getByRole("button", { name: "Close" }).click();
		await expect(now).toBeFocused();
		expect(await outline()).toBe("none");
	});

	test("a release opened from the bar shows its songs without scrolling", async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 664 });
		await page.goto("/releases");
		await page.getByRole("main").getByRole("button", { name: "Play Harbor" }).click();
		const now = player(page).locator("[data-now]");
		await now.click();
		await now.click();
		const releases = page.getByRole("dialog", { name: "Releases" });
		const third = releases.getByRole("listitem").nth(2);
		const song = await third.boundingBox();
		const bar = await now.boundingBox();
		if (!song || !bar) throw new Error("The release is not open.");
		expect(song.y + song.height).toBeLessThanOrEqual(bar.y);
	});

	test("the page does not scroll behind the open player", async ({ page }) => {
		await playLoneStar(page);
		const scrolled = () => page.evaluate(() => window.scrollY);
		await page.evaluate(() => window.scrollTo(0, 60));
		await player(page).locator("[data-now]").click();

		// Chrome keeps a scroll over the windows to itself, Safari does not. Over the bar both would
		// scroll the page.
		await player(page).getByRole("button", { name: "Open releases" }).click();
		for (const y of [300, 720]) {
			await page.mouse.move(180, y);
			await page.mouse.wheel(0, 2000);
			// Nothing tells that a scroll did not happen.
			await page.waitForTimeout(300);
			expect(await scrolled()).toBe(60);
		}
		await page.keyboard.press("Escape");

		await page.mouse.move(180, 300);
		await page.mouse.wheel(0, 100);
		await expect.poll(scrolled).toBeGreaterThan(60);
	});

	test("on a low screen nothing on the song's screen overlaps", async ({ page }) => {
		await page.setViewportSize({ width: 320, height: 480 });
		await playLoneStar(page);
		await player(page).locator("[data-now]").click();
		await atRest(page);
		const song = await player(page).locator("[data-now]").boundingBox();
		const extras = await player(page).locator("[data-track-extras]").boundingBox();
		if (!song || !extras) throw new Error("The song's screen is not open.");
		expect(extras.y).toBeGreaterThanOrEqual(song.y + song.height);
		await expect(player(page).locator("[data-toggle]")).toBeInViewport({ ratio: 1 });
	});

	test("on a low screen only the cover gets smaller", async ({ page }) => {
		await page.setViewportSize({ width: 375, height: 553 });
		await playLoneStar(page);
		await player(page).locator("[data-now]").click();
		await atRest(page);
		const edges = (selector: string) =>
			player(page)
				.locator(selector)
				.evaluate((element) => {
					const { left, right } = element.getBoundingClientRect();
					return [Math.round(left), Math.round(right)];
				});
		expect(await edges("[data-progress]")).toEqual([16, 359]);
		expect((await edges("[data-title]"))[0]).toBe(16);
		expect((await edges("[data-track-extras] download-button svg"))[0]).toBe(16);
		expect((await edges("[data-open-lyrics] svg"))[1]).toBe(359);
		const [left = 0, right = 0] = await edges("[data-cover]");
		expect(left).toBeGreaterThan(16);
		expect(left + right).toBe(375);
		const bar = player(page).locator("[data-bar]");
		expect(await bar.evaluate((e) => e.scrollHeight - e.clientHeight)).toBe(0);
		const open = player(page).getByRole("button", { name: "Open releases" });
		await expect(open).toBeInViewport({ ratio: 1 });
	});

	test("large text leaves most of the screen to the page", async ({ page }) => {
		const session = await page.context().newCDPSession(page);
		await session.send("Page.enable");
		await session.send("Page.setFontSizes", { fontSizes: { standard: 32, fixed: 32 } });
		await playLoneStar(page);
		const box = await player(page).locator("[data-bar]").boundingBox();
		expect(box?.height).toBeLessThan(740 / 3);
		const room = await page.locator("main").evaluate((main) => {
			const { paddingTop, paddingBottom } = getComputedStyle(main);
			return Number.parseFloat(paddingBottom) - Number.parseFloat(paddingTop);
		});
		expect(room).toBeGreaterThanOrEqual(box?.height ?? Number.POSITIVE_INFINITY);
	});
});

test.describe("on a touch screen", () => {
	test.use({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true });

	test("the color for the mouse does not stay after a tap", async ({ page }) => {
		await playLoneStar(page);
		const now = player(page).locator("[data-now]");
		// Chrome does not keep :hover after a tap in tests, so the mouse stands in for the finger.
		await now.hover();
		expect(await now.evaluate((element) => element.matches(":hover"))).toBe(true);
		await expect(player(page).locator("[data-now] [data-release]")).toHaveCSS(
			"color",
			"rgb(255, 255, 255)",
		);
	});
});

test("the mouse colors the name of the release in the bar", async ({ page }) => {
	await playLoneStar(page);
	await player(page).locator("[data-now]").hover();
	await expect(player(page).locator("[data-now] [data-release]")).toHaveCSS(
		"color",
		"rgb(203, 178, 255)",
	);
});

test.describe("pulled down by a finger", () => {
	test.use({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true });

	test("the song closes by its strip and its cover, and comes back after a short pull", async ({
		page,
	}) => {
		await playLoneStar(page);
		const { pull, lift } = await finger(page);
		const now = player(page).locator("[data-now]");
		const next = player(page).getByRole("button", { name: "Next" });
		const sheet = player(page).locator("[data-bar]");
		const main = page.locator("main");

		for (const from of [30, 200]) {
			await now.click();
			await atRest(page);
			await expect(next).toBeVisible();
			await expect(main).toBeHidden();
			await pull([100, from], [100, from + 400]);
			await expect(main).toBeVisible();
			expect((await sheet.boundingBox())?.y).toBeGreaterThan(300);
			// Slow at the start, it would seem to wait after the finger.
			const motion = page.waitForFunction(
				() => document.documentElement.dataset.playerMotion === "down song pulled",
			);
			await lift();
			await motion;
			await expect(next).toBeHidden();
			await expect(main).toHaveJSProperty("inert", false);
			await expect(sheet).toHaveCSS("translate", "none");
		}

		await now.click();
		await atRest(page);
		await pull([100, 200], [100, 280], 40);
		await page.waitForTimeout(150);
		await lift();
		await expect(main).toBeHidden();
		await expect(sheet).toHaveCSS("translate", "none");
		await expect(next).toBeVisible();
		await expect(page.getByRole("dialog")).toBeHidden();
	});

	test("the bar is back in its place when the page changes during a pull", async ({ page }) => {
		await playLoneStar(page);
		await page.getByRole("navigation").getByRole("link", { name: "Photo" }).click();
		await expect(page.locator("main h1")).toHaveText("Photo");
		await player(page).locator("[data-now]").click();
		await atRest(page);
		const { pull, lift } = await finger(page);
		const sheet = player(page).locator("[data-bar]");
		await pull([100, 30], [100, 170]);
		await expect(sheet).toHaveAttribute("data-pulled");
		await page.evaluate(() => history.back());
		await expect(page.locator("main h1")).toHaveText("News and releases");
		await lift();
		await expect(sheet).not.toHaveAttribute("data-pulled");
		await expect(sheet).toHaveCSS("translate", "none");
		await expect(player(page).locator("[data-toggle]")).toBeInViewport({ ratio: 1 });
	});

	test("lyrics still follow the song after a short pull", async ({ page }) => {
		await playLoneStar(page);
		await player(page).locator("[data-now]").click();
		await player(page).getByRole("button", { name: "Lyrics" }).click();
		await atRest(page);
		const lyrics = page.getByRole("dialog", { name: "Lyrics" });
		await expect(lyrics).toContainText("First line");
		const { pull, lift } = await finger(page);
		await pull([100, 30], [100, 90], 40);
		await page.waitForTimeout(150);
		await lift();
		await atRest(page);
		await expect(lyrics).toHaveCSS("translate", "none");
		await expect(lyrics).toBeVisible();
		await expect(lyrics.getByRole("button", { name: "Back to current line" })).toBeHidden();
	});

	test("releases and lyrics close to the page, and the bar leads to the song", async ({ page }) => {
		await playLoneStar(page);
		const { pull, lift } = await finger(page);
		const now = player(page).locator("[data-now]");
		const next = player(page).getByRole("button", { name: "Next" });
		const main = page.locator("main");

		await now.click();
		await player(page).getByRole("button", { name: "Lyrics" }).click();
		await atRest(page);
		const lyrics = page.getByRole("dialog", { name: "Lyrics" });
		await pull([100, 30], [100, 400]);
		await expect(main).toBeVisible();
		await lift();
		await expect(lyrics).toBeHidden();
		await expect(next).toBeHidden();
		await expect(main).toHaveJSProperty("inert", false);

		await now.click();
		for (const close of [
			() => lyrics.getByRole("button", { name: "Close" }).click(),
			() => page.keyboard.press("Escape"),
		]) {
			await player(page).getByRole("button", { name: "Lyrics" }).click();
			await atRest(page);
			await close();
			await expect(lyrics).toBeHidden();
			await expect(next).toBeHidden();
			await expect(now).toBeFocused();
			await now.click();
			await atRest(page);
		}

		await player(page).getByRole("button", { name: "Lyrics" }).click();
		await atRest(page);
		await now.click();
		await expect(lyrics).toBeHidden();
		await expect(next).toBeVisible();

		await player(page).getByRole("button", { name: "Open releases" }).click();
		await atRest(page);
		const releases = page.getByRole("dialog", { name: "Releases" });
		const strip = releases.getByRole("button", { name: "Close" });
		await releases.evaluate((dialog) => dialog.scrollTo(0, 100));
		await pull([100, 300], [100, 380]);
		await lift();
		await expect.poll(() => releases.evaluate((dialog) => dialog.scrollTop)).toBeLessThan(100);
		await expect(releases).toHaveCSS("translate", "none");

		await stopsCoasting(releases);
		await releases.evaluate((dialog) => dialog.scrollTo(0, 200));
		await pull([100, 30], [100, 400]);
		expect((await strip.boundingBox())?.y).toBeGreaterThan(300);
		await lift();
		await expect(releases).toBeHidden();
		await expect(next).toBeHidden();
		await expect(main).toHaveJSProperty("inert", false);
	});
});

test.describe("the way things move", () => {
	test.use({ viewport: { width: 375, height: 740 } });

	const openAll = "site-player [data-open-releases]";
	const releases = 'dialog[data-window="releases"]';
	const lyrics = 'dialog[data-window="lyrics"]';

	/** Presses, and tells which way the player goes and which named parts move, as "part: motion". */
	const press = (page: Page, selector: string) =>
		page.evaluate(async (selector) => {
			const { dataset } = document.documentElement;
			document.querySelector<HTMLElement>(selector)?.click();
			const started = () => dataset.playerMotion !== "start";
			while (!started()) await new Promise(requestAnimationFrame);
			await new Promise(requestAnimationFrame);
			const moves = document.getAnimations().flatMap((animation) => {
				const { pseudoElement } = animation.effect as KeyframeEffect;
				const part = pseudoElement?.match(/^::view-transition-(\w+)\(player-(\w+)\)$/);
				if (!part) return [];
				// The build adds a suffix to the names of our own keyframes.
				const name = (animation as CSSAnimation).animationName;
				const own = name.match(/(from|to)-below/)?.[0];
				return own ? [`${part[2]}: ${own}`] : part[1] === "group" ? [`${part[2]}: flies`] : [];
			});
			return { way: dataset.playerMotion, moves };
		}, selector);

	test("the song grows out of the bar and turns into it again", async ({ page }) => {
		await playLoneStar(page);
		const flying = ["bar", "cover", "names", "progress", "toggle"].map((part) => `${part}: flies`);
		const up = await press(page, "[data-now]");
		expect(up.way).toBe("up song");
		expect(up.moves).toEqual(expect.arrayContaining(flying));
		await atRest(page);
		await expect(page.locator("main")).toBeHidden();

		const down = await press(page, "[data-collapse]");
		expect(down.way).toBe("down song");
		expect(down.moves).toEqual(expect.arrayContaining(flying));
		await atRest(page);
		await expect(player(page).getByRole("button", { name: "Next" })).toBeHidden();
	});

	test("windows slide from the page and to it, and stand still under the song", async ({
		page,
	}) => {
		await playLoneStar(page);
		for (const [open, window] of [
			["[data-open-lyrics]", lyrics],
			[openAll, releases],
		]) {
			await press(page, "[data-now]");
			await atRest(page);
			const { way, moves } = await press(page, open);
			expect(way).toBe("inside song");
			expect(moves.join()).not.toContain("below");
			await atRest(page);
			const closing = await press(page, `${window} [data-close]`);
			expect(closing.way).toBe("down");
			expect(closing.moves).toContain("window: to-below");
			await atRest(page);
			await expect(page.locator(window)).toBeHidden();
		}

		await page.setViewportSize({ width: 1280, height: 800 });
		expect((await press(page, openAll)).moves).toContain("window: from-below");
	});

	test("a sheet opened again on its way down stays open", async ({ page }) => {
		await playLoneStar(page);
		const quickly = (...selectors: string[]) =>
			page.evaluate(async (selectors) => {
				for (const selector of selectors) {
					document.querySelector<HTMLElement>(selector)?.click();
					await new Promise((resolve) => setTimeout(resolve, 80));
				}
			}, selectors);
		await quickly("[data-now]", "[data-collapse]", "[data-now]");
		await atRest(page);
		await expect(player(page).getByRole("button", { name: "Next" })).toBeVisible();

		await page.setViewportSize({ width: 1280, height: 800 });
		await quickly(openAll, openAll, openAll);
		await atRest(page);
		await expect(page.locator(releases)).toBeVisible();
		await expect(page.locator(releases).getByRole("article")).toHaveCount(2);
	});

	test("nothing moves for visitors who ask for less motion", async ({ page }) => {
		await page.emulateMedia({ reducedMotion: "reduce" });
		await playLoneStar(page);
		expect(await press(page, "[data-now]")).toEqual({ way: undefined, moves: [] });
		await expect(player(page).getByRole("button", { name: "Next" })).toBeVisible();
		await press(page, openAll);
		await expect(page.locator(releases)).toBeVisible();
	});

	test("without view transitions everything opens and closes at once", async ({ page }) => {
		await page.addInitScript(() => {
			Object.assign(Document.prototype, { startViewTransition: undefined });
		});
		await playLoneStar(page);
		await press(page, "[data-now]");
		await press(page, openAll);
		await expect(page.locator(releases)).toBeVisible();
		await press(page, `${releases} [data-close]`);
		await expect(page.locator(releases)).toBeHidden();
		await expect(page.locator("main")).toBeVisible();
	});
});

test.describe("the page", () => {
	test.use({ viewport: { width: 375, height: 740 } });

	// Safari on iPhone shows the background of <html> above the page while pages change.
	test("is dark above the header and light below it", async ({ page }) => {
		await page.goto("/photo");
		await expect(page.locator("html")).toHaveCSS("background-color", "rgb(22, 0, 33)");
		const main = page.locator("main");
		await expect(main).toHaveCSS("background-color", "rgb(248, 245, 255)");
		const box = await main.boundingBox();
		if (!box) throw new Error("The page is not there.");
		expect(box.y + box.height).toBeGreaterThanOrEqual(740);
	});
});
