import { expect, type Page, test } from "@playwright/test";
import { finger } from "./finger";

const album = "/photo/pier-night/";
const viewer = (page: Page) => page.getByRole("dialog", { name: "Photos: Pier Night" });
const tile = (page: Page, name: string) => page.locator("main").getByRole("link", { name });
const address = (page: Page) => page.evaluate(() => location.pathname + location.hash);
const atRest = (page: Page) => expect(page.locator("html:not([data-photo-motion])")).toHaveCount(1);
const photo = (page: Page, name: string) => viewer(page).getByRole("img", { name });

async function expectOpen(page: Page, name: string, file: string) {
	await expect(photo(page, name)).toBeInViewport({ ratio: 0.9 });
	await expect.poll(() => address(page)).toBe(`${album}#${file}`);
}

test("photos turn over by arrows and keys, and back closes them at once", async ({ page }) => {
	await page.goto("/photo/");
	await page.getByRole("main").getByRole("link", { name: "Pier Night" }).click();
	await tile(page, "The stage").click();
	await atRest(page);
	await expectOpen(page, "The stage", "stage");
	await expect(viewer(page).getByRole("button", { name: "Previous photo" })).toBeHidden();
	await expect(page.locator("header")).toBeHidden();

	await viewer(page).getByRole("button", { name: "Next photo" }).click();
	await expectOpen(page, "The singer", "singer");
	await page.keyboard.press("ArrowRight");
	await page.keyboard.press("ArrowRight");
	await expectOpen(page, "The drummer", "drummer");
	await page.keyboard.press("ArrowRight");
	await expectOpen(page, "The encore", "encore");
	await expect(viewer(page).getByRole("button", { name: "Next photo" })).toBeHidden();

	await page.goBack();
	await expect(viewer(page)).toBeHidden();
	expect(await address(page)).toBe(album);
	await expect(tile(page, "The encore")).toBeFocused();
	await expect(tile(page, "The encore")).toBeInViewport({ ratio: 1 });
	await atRest(page);

	await page.goForward();
	await expectOpen(page, "The encore", "encore");
	await page.goBack();
	await expect(viewer(page)).toBeHidden();
	await page.goBack();
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Photo");
});

for (const path of ["/photo/", album]) {
	test(`the first picture of ${path} loads before the others`, async ({ page }) => {
		await page.goto(path);
		const pictures = page.locator("main li img");
		await expect(pictures.first()).toHaveAttribute("fetchpriority", "high");
		await expect(pictures.first()).toHaveAttribute("loading", "eager");
		await expect(page.locator("main img[fetchpriority]")).toHaveCount(1);
	});
}

test("an album says where and when it was, and who took the photos", async ({ page }) => {
	await page.goto("/photo/");
	const link = page.getByRole("main").getByRole("link", { name: "Pier Night" });
	await expect(link).toContainText("Saint Petersburg, Russia");
	await expect(link).toContainText("June 12, 2021");
	await link.click();

	const photographer = page.getByRole("link", { name: "Ann Lee" });
	await expect(photographer).toHaveAttribute("href", "https://example.com/ann-lee");
	await expect(photographer).toHaveAttribute("target", "_blank");
	await page.getByRole("link", { name: "Back to photos" }).click();
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Photo");
});

test("the close button and Escape leave one step of history", async ({ page }) => {
	await page.goto(album);
	const length = await page.evaluate(() => history.length);
	for (const close of [
		() => viewer(page).getByRole("button", { name: "Close" }).dblclick(),
		() => page.keyboard.press("Escape"),
	]) {
		await tile(page, "The singer").click();
		await atRest(page);
		await expectOpen(page, "The singer", "singer");
		await close();
		await expect(viewer(page)).toBeHidden();
		await atRest(page);
		expect(await address(page)).toBe(album);
	}
	expect(await page.evaluate(() => history.length)).toBe(length + 1);
});

test("a photo opened by its address closes to the album, also after a reload", async ({ page }) => {
	await page.goto("/");
	await page.goto(`${album}#drummer`);
	await expectOpen(page, "The drummer", "drummer");
	await page.reload();
	await expectOpen(page, "The drummer", "drummer");
	await viewer(page).getByRole("button", { name: "Close" }).click();
	await expect(viewer(page)).toBeHidden();
	expect(await address(page)).toBe(album);
	await expect(tile(page, "The drummer")).toBeInViewport({ ratio: 1 });

	await tile(page, "The crowd").click();
	await expectOpen(page, "The crowd", "crowd");
	await page.reload();
	await expectOpen(page, "The crowd", "crowd");
	await page.keyboard.press("Escape");
	await expect(viewer(page)).toBeHidden();
	await page.goBack();
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("News and releases");
});

test("music plays on, and the player's windows close before the photo", async ({ page }) => {
	await page.goto(album);
	const player = page.getByRole("region", { name: "Player" });
	await player.getByRole("button", { name: "Play", exact: true }).click();
	await tile(page, "The crowd").click();
	await atRest(page);
	await expect(player.getByRole("button", { name: "Pause", exact: true })).toBeVisible();

	await player.getByRole("button", { name: "Open releases" }).click();
	await expect(page.getByRole("dialog", { name: "Releases" })).toBeVisible();
	await expect(viewer(page)).toBeHidden();
	await page.keyboard.press("ArrowRight");
	await page.keyboard.press("Escape");
	await expect(page.getByRole("dialog", { name: "Releases" })).toBeHidden();
	await expectOpen(page, "The crowd", "crowd");
	await expect(page.locator("header")).toBeHidden();

	await player.getByRole("slider", { name: "Volume" }).focus();
	await page.keyboard.press("ArrowLeft");
	await expectOpen(page, "The crowd", "crowd");
	await expect(player.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
});

test("a photo flies from its tile, and back into the tile of the one that is open", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1280, height: 720 });
	await page.goto(album);
	/** The size of the flying photo at the start and at the end. */
	const flight = (action: "tile" | "close") =>
		page.evaluate(async (action) => {
			const selector = action === "tile" ? 'a[href="#stage"]' : "[data-close]";
			document.querySelector<HTMLElement>(`photo-viewer ${selector}`)?.click();
			const group = () =>
				document
					.getAnimations()
					.find(
						({ effect }) =>
							(effect as KeyframeEffect).pseudoElement === "::view-transition-group(photo)",
					);
			while (!group()) await new Promise(requestAnimationFrame);
			const flying = group() as Animation;
			flying.pause();
			const size = () => {
				const { width, height } = getComputedStyle(
					document.documentElement,
					"::view-transition-group(photo)",
				);
				return [width, height].map((side) => Math.round(Number.parseFloat(side)));
			};
			flying.currentTime = 0;
			const start = size();
			flying.currentTime = 359.9;
			const end = size();
			flying.finish();
			return { start, end };
		}, action);
	const size = async (name: string, scope = page.locator("[data-grid]")) => {
		const box = await scope.getByRole("img", { name }).boundingBox();
		return [box?.width, box?.height].map((side) => Math.round(side ?? 0));
	};

	const small = await size("The stage");
	const opening = await flight("tile");
	await atRest(page);
	expect(opening).toEqual({ start: small, end: await size("The stage", viewer(page)) });

	for (const _ of "123") await page.keyboard.press("ArrowRight");
	await expectOpen(page, "The drummer", "drummer");
	const large = await size("The drummer", viewer(page));
	expect(large[0]).toBeLessThan(large[1]);
	const closing = await flight("close");
	await atRest(page);
	expect(closing).toEqual({ start: large, end: await size("The drummer") });
	await expect(tile(page, "The drummer")).toBeInViewport({ ratio: 1 });
});

test("without motion a photo opens and closes at once", async ({ page }) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto(album);
	await tile(page, "The stage").click();
	await expectOpen(page, "The stage", "stage");
	await expect(page.locator("html[data-photo-motion]")).toHaveCount(0);
	await page.keyboard.press("Escape");
	await expect(viewer(page)).toBeHidden();
});

for (const [width, height] of [
	[1440, 750],
	[375, 740],
	[740, 375],
]) {
	test(`whole photos fit above the player at ${width}×${height}`, async ({ page }) => {
		await page.setViewportSize({ width, height });
		for (const [name, file] of [
			["The stage", "stage"],
			["The singer", "singer"],
		]) {
			await page.goto(`${album}#${file}`);
			await page.reload();
			await expectOpen(page, name, file);
			const box = await photo(page, name).boundingBox();
			const bar = await page.locator("[data-bar]").boundingBox();
			if (!box || !bar) throw new Error("The photo or the bar is not on the page.");
			expect(box.y).toBeGreaterThanOrEqual(0);
			expect(box.y + box.height).toBeLessThanOrEqual(bar.y + 1);
			expect(box.width).toBeLessThanOrEqual(width);
			expect(box.width / box.height).toBeCloseTo(file === "stage" ? 1.5 : 2 / 3, 1);
		}
	});
}

test("a resize while an arrow turns the photo over does not skip one", async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 720 });
	await page.goto(`${album}#stage`);
	await expectOpen(page, "The stage", "stage");
	await page.evaluate(() => document.querySelector<HTMLElement>("[data-next]")?.click());
	await page.setViewportSize({ width: 1000, height: 720 });
	await expectOpen(page, "The singer", "singer");
	await page.keyboard.press("ArrowRight");
	await expectOpen(page, "The crowd", "crowd");
});

test.describe("with a finger", () => {
	test.use({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true });

	test("a swipe turns the photo over, a pull down closes it", async ({ page }) => {
		await page.goto(album);
		await tile(page, "The stage").tap();
		await atRest(page);
		const { pull, lift } = await finger(page);
		await pull([300, 350], [60, 360]);
		await lift();
		await expectOpen(page, "The singer", "singer");

		const strip = page.locator("[data-strip]");
		await pull([180, 300], [190, 345]);
		await lift();
		await page.waitForTimeout(150);
		// Slow enough not to be thrown, or it has closed by now.
		await pull([180, 200], [190, 500]);
		await expect(strip).toHaveAttribute("data-pulled");
		await expect(page.locator("header")).toBeVisible();
		await lift();
		await expect(viewer(page)).toBeHidden();
		await atRest(page);
		await expect(strip).not.toHaveAttribute("data-pulled");
		expect(await address(page)).toBe(album);
		await expect(page.locator("header")).toBeVisible();
	});

	test("back during a pull leaves the next photo in its place", async ({ page }) => {
		await page.goto(album);
		await tile(page, "The stage").tap();
		await atRest(page);
		const { pull, lift } = await finger(page);
		await pull([180, 200], [190, 500]);
		await page.evaluate(() => history.back());
		await expect(viewer(page)).toBeHidden();
		await atRest(page);
		await lift();

		const strip = page.locator("[data-strip]");
		await expect(strip).not.toHaveAttribute("data-pulled");
		await tile(page, "The singer").tap();
		await atRest(page);
		await expectOpen(page, "The singer", "singer");
		await expect(strip).toHaveCSS("translate", "none");
		await pull([180, 200], [190, 500]);
		await lift();
		await expect(viewer(page)).toBeHidden();
	});

	test("on a page enlarged before the album a finger moves the photo", async ({ page }) => {
		await page.goto("/photo/");
		const session = await page.context().newCDPSession(page);
		await session.send("Emulation.setPageScaleFactor", { pageScaleFactor: 2 });
		await page.evaluate(() => document.querySelector<HTMLElement>("main li a")?.click());
		await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pier Night");
		expect(await page.evaluate(() => visualViewport?.scale)).toBe(2);
		await page.evaluate(() => document.querySelector<HTMLElement>("[data-grid] a")?.click());
		await atRest(page);
		await expect(viewer(page)).toBeVisible();

		const { pull, lift } = await finger(page);
		await pull([300, 300], [60, 310]);
		await lift();
		await pull([180, 100], [190, 500]);
		await lift();
		// Long enough for a photo to turn over or to close.
		await page.waitForTimeout(600);
		await expect(viewer(page)).toBeVisible();
		expect(await address(page)).toBe(`${album}#stage`);
	});
});
