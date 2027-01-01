import { expect, type Locator, test } from "@playwright/test";

test("lyrics open under their song and close from the middle of the text", async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 720 });
	await page.goto("/releases/harbor/");
	const main = page.getByRole("main");
	await expect(main.getByRole("button", { name: "Lyrics" })).toHaveCount(1);
	const button = main.getByRole("button", { name: "Lyrics of Old Pier" });
	const text = main.getByText("The boards remember");
	await expect(text).toBeHidden();

	await button.click();
	await expect(text).toBeVisible();
	await expect(button).toHaveAttribute("aria-expanded", "true");
	await page.mouse.move(600, 300);
	await page.mouse.wheel(0, 1500);
	await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(1200);
	await expect(button).toBeInViewport();

	await button.click();
	await expect(text).toBeHidden();
	await expect(button).toBeInViewport();
});

test("lyrics opened before the scripts have loaded can be closed", async ({ page }) => {
	let release = () => {};
	const held = new Promise<void>((resolve) => {
		release = resolve;
	});
	await page.route(/\.js$/, async (route) => {
		await held;
		await route.continue();
	});
	await page.goto("/releases/harbor/", { waitUntil: "commit" });
	const main = page.getByRole("main");
	const text = main.locator("[data-song-lyrics]");
	await text.evaluate((element) => element.removeAttribute("hidden"));
	release();
	const button = main.getByRole("button", { name: "Lyrics of Old Pier" });
	await expect(button).toHaveAttribute("aria-expanded", "true");
	await button.click();
	await expect(text).toBeHidden();
});

test("the back button finds the page with the same lyrics open and in the same place", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1280, height: 850 });
	await page.goto("/releases/");
	const main = page.getByRole("main");
	await main.getByRole("button", { name: "Lyrics of Lone Star" }).click();
	const link = main.getByRole("link", { name: "Harbor" });
	const top = () => link.evaluate((element) => element.getBoundingClientRect().top);
	await page.evaluate((by) => scrollBy(0, by), (await top()) - 400);
	await expect.poll(top).toBeCloseTo(400, 0);
	await link.click();
	const heading = page.getByRole("heading", { level: 1 });
	await expect(heading).toHaveText("Harbor");
	await expect(main.getByText("The boards remember")).toBeHidden();
	await page.goBack();
	await expect(heading).toHaveText("Releases");
	await expect(main.getByText("Second verse")).toBeVisible();
	await expect(main.getByRole("button", { name: "Lyrics of Lone Star" })).toHaveAttribute(
		"aria-expanded",
		"true",
	);
	await expect.poll(top).toBeCloseTo(400, 0);
});

test("the browser's search on the page opens the lyrics", async ({ page }) => {
	await page.goto("/releases/harbor/#:~:text=Wave%20number%2030");
	const button = page.getByRole("main").getByRole("button", { name: "Lyrics of Old Pier" });
	await expect(button).toHaveAttribute("aria-expanded", "true");
	await expect(page.getByText("The boards remember")).toBeVisible();
});

test("a single shows its lyrics at once", async ({ page }) => {
	await page.goto("/releases/lone-star/");
	const main = page.getByRole("main");
	await expect(main.getByText("Second verse")).toBeVisible();
	await expect(main.getByRole("button", { name: "Lyrics" })).toHaveCount(0);
	await expect(main.getByRole("button", { name: "Shuffle" })).toHaveCount(0);
	await expect(main.getByRole("button", { name: "Download Lone Star" })).toHaveCount(1);
});

test("the home page mixes news and releases by date, and news go first on the same day", async ({
	page,
}) => {
	await page.goto("/");
	const articles = page.getByRole("main").getByRole("article");
	await expect(articles).toHaveCount(5);
	await expect(articles.nth(0)).toContainText("Lone Star is out.");
	await expect(articles.nth(0)).toContainText("May 1, 2021");
	await expect(articles.nth(1).getByRole("heading")).toHaveText("Lone Star");
	await expect(articles.nth(2)).toContainText("The van is fixed.");
	await expect(articles.nth(3).getByRole("heading")).toHaveText("Harbor");
	const links = articles.nth(2).getByRole("link");
	await expect(links).toHaveText(["the photos", /Night Show #12\s*Example Radio/]);
	for (const link of await links.all()) await expect(link).toHaveAttribute("target", "_blank");
	await expect(articles.nth(0).getByRole("link")).not.toHaveAttribute("target");
});

test("a single from an album looks like a release and plays its song from the album", async ({
	page,
}) => {
	await page.goto("/");
	const single = page.getByRole("main").getByRole("article").last();
	await expect(single.getByRole("heading")).toHaveText("Old Pier");
	await expect(single).toContainText("Single 2020");
	const main = page.getByRole("main");
	await expect(main.getByText("Our first song.")).toBeVisible();
	await expect(main.getByText("March 1, 2020")).toBeVisible();
	await expect(single.getByRole("link", { name: "Add to Spotify" })).toHaveAttribute(
		"href",
		"https://open.spotify.com/album/old-pier",
	);
	await single.getByRole("button", { name: "Play Old Pier" }).click();
	await expect(single.getByRole("button", { name: "Pause Old Pier" })).toBeVisible();
	const bar = page.locator("site-player [data-now]");
	await expect(bar).toContainText("Harbor");
	await expect(bar).toContainText("Old Pier");
	await single.getByRole("link", { name: "Old Pier", exact: true }).click();
	await expect(page).toHaveURL(/\/releases\/harbor\/$/);
});

test("the releases page keeps the chosen view", async ({ page }) => {
	await page.goto("/releases/");
	const main = page.getByRole("main");
	const song = main.getByRole("button", { name: "Play Salt Wind" });
	await expect(song).toBeVisible();
	await main.getByRole("button", { name: "Tiles" }).click();
	await expect(song).toBeHidden();
	await page.reload();
	await expect(main.getByRole("article")).toHaveCount(2);
	await expect(song).toBeHidden();
});

test("on a phone releases are tiles before any script file has loaded", async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 740 });
	await page.route(/\.js$/, (route) => route.abort());
	await page.goto("/releases/");
	const main = page.getByRole("main");
	await expect(main.getByRole("article")).toHaveCount(2);
	await expect(main.getByRole("button", { name: "Play Salt Wind" })).toBeHidden();
	await expect(main.getByRole("button", { name: "Tiles" })).toHaveAttribute("aria-pressed", "true");
});

test("a release opened by its address leads back to all releases, and the music goes on", async ({
	page,
}) => {
	await page.goto("/releases/harbor/");
	await page.getByRole("button", { name: "Play Salt Wind" }).click();
	const pause = page
		.getByRole("region", { name: "Player" })
		.getByRole("button", { name: "Pause", exact: true });
	await expect(pause).toBeVisible();
	await page.getByRole("main").getByRole("link", { name: "Back to releases" }).click();
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Releases");
	await expect(pause).toBeVisible();
});

test("on a phone the songs of a release are on the first screen of its page", async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 740 });
	await page.goto("/releases/harbor/");
	const song = await page.getByRole("button", { name: "Play Low Tide" }).boundingBox();
	const bar = await page.locator("[data-bar]").boundingBox();
	if (!song || !bar) throw new Error("The song or the bar is not on the page.");
	expect(song.y + song.height).toBeLessThanOrEqual(bar.y);
});

test("lyrics open in the list on the releases page, also of a single", async ({ page }) => {
	await page.goto("/releases/");
	const main = page.getByRole("main");
	await expect(main.getByRole("button", { name: "Lyrics" })).toHaveCount(2);
	for (const [song, line] of [
		["Lone Star", "Second verse"],
		["Old Pier", "The boards remember"],
	]) {
		await expect(main.getByText(line)).toBeHidden();
		await main.getByRole("button", { name: `Lyrics of ${song}` }).click();
		await expect(main.getByText(line)).toBeVisible();
	}
});

for (const [what, height, stays] of [
	["the title, the platforms and the menu stay", 900, true],
	["in a low window only the menu stays", 700, false],
] as const) {
	test(`${what} on the screen, and nothing hides under them`, async ({ page }) => {
		await page.setViewportSize({ width: 1280, height });
		await page.goto("/releases/harbor/#:~:text=Wave%20number%2030");
		const main = page.getByRole("main");
		const header = page.getByRole("banner");
		await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(300);
		await expect(header.getByRole("link", { name: "Releases" })).toBeInViewport({ ratio: 1 });
		const title = header.getByRole("link", { name: "Spring Winds" });
		for (const part of [title, header.getByRole("link", { name: "Bandcamp" })]) {
			if (stays) await expect(part).toBeInViewport({ ratio: 1 });
			else await expect(part).not.toBeInViewport();
		}

		const top = async (part: Locator) => (await part.boundingBox())?.y ?? Number.NaN;
		const headerEnd = async () => {
			const box = await header.boundingBox();
			return box ? box.y + box.height : Number.NaN;
		};
		const button = main.getByRole("button", { name: "Lyrics of Old Pier" });
		expect(await top(button)).toBeGreaterThan(await headerEnd());

		// Going back with the keyboard must not leave the focus under the header.
		await button.focus();
		for (let step = 0; step < 6; step++) {
			await page.keyboard.press("Shift+Tab");
			expect(await top(page.locator(":focus"))).toBeGreaterThan((await headerEnd()) - 1);
		}
	});
}

test("more opens the band's other pages, also from the keyboard", async ({ page }) => {
	await page.goto("/");
	const header = page.getByRole("banner");
	const more = header.getByRole("button", { name: "more platforms" });
	const instagram = header.getByRole("link", { name: "Instagram" });
	await expect(instagram).toBeHidden();
	await more.focus();
	await page.keyboard.press("Enter");
	await expect(instagram).toBeInViewport({ ratio: 1 });
	await expect(instagram).toHaveAttribute("target", "_blank");
	await page.keyboard.press("Tab");
	await expect(instagram).toBeFocused();
	await page.keyboard.press("Escape");
	await expect(instagram).toBeHidden();
	await expect(more).toBeFocused();
});

test("links to other platforms stay the same elements on navigation, and their menu closes", async ({
	page,
}) => {
	await page.goto("/");
	const header = page.getByRole("banner");
	const more = header.getByRole("button", { name: "more platforms" });
	const instagram = header.getByRole("link", { name: "Instagram" });
	const spotify = await header.getByRole("link", { name: "Spotify" }).elementHandle();

	await header.getByRole("link", { name: "Releases" }).click();
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Releases");
	expect(await spotify?.evaluate((link) => link.isConnected)).toBe(true);
	await more.click();
	await expect(instagram).toBeVisible();

	await page.goBack();
	await expect(page).toHaveTitle("Spring Winds");
	await expect(instagram).toBeHidden();
	await more.click();
	await expect(instagram).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(instagram).toBeHidden();
});

for (const [width, height] of [
	[320, 640],
	[375, 740],
	[600, 900],
	[720, 900],
	[834, 700],
	[1100, 900],
	[1440, 900],
]) {
	test(`the header has the address of the band at ${width}×${height}, and nothing overlaps it`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height });
		await page.goto("/");
		const header = page.getByRole("banner");
		const email = header.getByRole("link", { name: "hello@springwinds.band" });
		await expect(email).toHaveAttribute("href", "mailto:hello@springwinds.band");
		await expect(email).toBeInViewport({ ratio: 1 });
		const box = async (part: Locator) => {
			const found = await part.boundingBox();
			if (!found) throw new Error("A part of the header is not on the page.");
			return found;
		};
		const own = await box(email);
		for (const name of ["Photo", "Spotify", "Spring Winds"]) {
			const other = await box(header.getByRole("link", { name }));
			const apart =
				other.x + other.width <= own.x ||
				own.x + own.width <= other.x ||
				other.y + other.height <= own.y ||
				own.y + own.height <= other.y;
			expect(apart, name).toBe(true);
		}
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
	});
}

test("RSS in the menu leads to a page where the address of the feed is copied, and the music goes on", async ({
	page,
	context,
}) => {
	await context.grantPermissions(["clipboard-read", "clipboard-write"]);
	await page.goto("/releases/harbor/");
	await page.getByRole("button", { name: "Play Salt Wind" }).click();
	const pause = page
		.getByRole("region", { name: "Player" })
		.getByRole("button", { name: "Pause", exact: true });
	await expect(pause).toBeVisible();

	const header = page.getByRole("banner");
	await header.getByRole("button", { name: "more platforms" }).click();
	await header.getByRole("link", { name: "RSS" }).click();
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("RSS");
	await expect(header.getByRole("link", { name: "RSS" })).toBeHidden();
	await expect(pause).toBeVisible();

	const main = page.getByRole("main");
	await main.getByRole("button", { name: "Copy" }).click();
	await expect(main.getByRole("status")).toHaveText("Copied");
	expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
		"https://springwinds.band/rss.xml",
	);
});

test("where copying is forbidden, the address of the feed is selected instead", async ({
	page,
}) => {
	await page.addInitScript(() => {
		Object.defineProperty(navigator, "clipboard", { value: undefined });
	});
	await page.goto("/rss/");
	const main = page.getByRole("main");
	await main.getByRole("button", { name: "Copy" }).click();
	await expect(main.getByRole("status")).toContainText("Could not copy");
	expect(await page.evaluate(() => String(getSelection()))).toBe(
		"https://springwinds.band/rss.xml",
	);
});
