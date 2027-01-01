import { expect, type Page, test } from "@playwright/test";
import { catchAudio, jumpTo, playhead, src, waitForSound } from "./probe";

const playing = (page: Page) =>
	page.getByRole("region", { name: "Player" }).getByRole("button", { name: "Pause" });
const pagesSaved = (page: Page) =>
	expect
		.poll(() => page.evaluate(async () => Boolean(await caches.match("/offline-files.json"))))
		.toBe(true);
const savedSongs = (page: Page) =>
	page.evaluate(async () => {
		if (!(await caches.has("music"))) return [];
		const keys = await (await caches.open("music")).keys();
		return keys
			.map(({ url }) => new URL(url).pathname)
			.filter((path) => path.startsWith("/audio/"));
	});
const main = (page: Page) => page.getByRole("main");

async function saveHarbor(page: Page) {
	await page.goto("/releases/harbor/");
	await main(page).getByRole("button", { name: "Save Harbor to listen offline" }).click();
	await expect(
		main(page).getByRole("button", { name: "Remove Harbor from offline" }),
	).toBeVisible();
	await pagesSaved(page);
}

test.beforeEach(({ page }) => catchAudio(page));

test("a saved release plays without a network, and music goes on between pages", async ({
	page,
	context,
}) => {
	await saveHarbor(page);
	await context.setOffline(true);
	await page.reload();
	await main(page).getByRole("button", { name: "Play Salt Wind" }).click();
	await waitForSound(page);

	await jumpTo(page, 6);
	await expect.poll(() => playhead(page)).toBeGreaterThan(6.1);

	const nav = page.getByRole("navigation");
	await nav.getByRole("link", { name: "Releases" }).click();
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Releases");
	await nav.getByRole("link", { name: "Photo" }).click();
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Photo");
	await nav.getByRole("link", { name: "Home" }).click();
	await expect(page).toHaveTitle("Spring Winds");
	await expect(playing(page)).toBeVisible();
	expect(await src(page)).toBe("/audio/harbor-2.mp4");
	expect(await playhead(page)).toBeGreaterThan(6.1);
});

test("without a network only saved releases can be played", async ({ page, context }) => {
	await saveHarbor(page);
	await context.setOffline(true);
	await page.goto("/releases/");
	await expect(main(page).getByRole("button", { name: "Play Lone Star" }).first()).toBeDisabled();
	await expect(main(page).getByRole("button", { name: "Save Lone Star" })).toBeDisabled();
	await expect(main(page).getByRole("button", { name: "Play Harbor" })).toBeEnabled();
	// The player would otherwise wait with the latest release, which is not saved.
	await expect(page.locator("site-player [data-title]")).toHaveText("Low Tide");

	await context.setOffline(false);
	await expect(main(page).getByRole("button", { name: "Play Lone Star" }).first()).toBeEnabled();
});

test("lyrics open without a network in the player", async ({ page, context }) => {
	await saveHarbor(page);
	await context.setOffline(true);
	await page.goto("/");
	await page.getByRole("button", { name: "Open releases" }).click();
	const dialog = page.getByRole("dialog");
	await dialog
		.getByRole("button", { name: /^Lyrics of/ })
		.first()
		.click();
	const text = dialog.locator("[data-song-lyrics]:not([hidden])");
	await expect(text).not.toBeEmpty();
	await expect(text).not.toHaveText(/Loading|could not be loaded/);
});

test("the button stops saving, goes on later and removes", async ({ page, context }) => {
	let release = () => {};
	const held = new Promise<void>((resolve) => {
		release = resolve;
	});
	// The requests go through the service worker, which page.route does not see.
	await context.route("**/audio/harbor-3.mp4", async (route) => {
		await held;
		await route.continue();
	});
	await page.goto("/releases/harbor/");
	await main(page).getByRole("button", { name: "Save Harbor to listen offline" }).click();
	await expect.poll(async () => (await savedSongs(page)).length).toBe(2);
	await main(page).getByRole("button", { name: "Stop saving Harbor" }).click();
	const save = main(page).getByRole("button", { name: "Save Harbor to listen offline" });
	await expect(save).toBeVisible();
	expect(await savedSongs(page)).toHaveLength(2);

	release();
	await save.click();
	await main(page).getByRole("button", { name: "Remove Harbor from offline" }).click();
	await expect(save).toBeVisible();
	await expect.poll(() => savedSongs(page)).toEqual([]);
});

test("a failure is told, and saving can be tried again", async ({ page, context }) => {
	await context.route("**/audio/harbor-2.mp4", (route) => route.abort());
	await page.goto("/releases/harbor/");
	const save = main(page).getByRole("button", { name: "Save Harbor to listen offline" });
	await save.click();
	await expect(main(page).getByRole("status").filter({ visible: true })).toContainText(
		"could not be saved",
	);

	// Also for those who were on another page when it failed.
	const nav = page.getByRole("navigation");
	await nav.getByRole("link", { name: "Releases" }).click();
	await context.unroute("**/audio/harbor-2.mp4");
	await main(page).getByRole("button", { name: "Harbor could not be saved, try again" }).click();
	await expect(
		main(page).getByRole("button", { name: "Remove Harbor from offline" }),
	).toBeVisible();
});

test("the site opens without a network for those who have saved nothing", async ({
	page,
	context,
}) => {
	await page.goto("/");
	await pagesSaved(page);
	await context.setOffline(true);
	await page.goto("/");
	// One size of the picture is saved, and it stands in for the others.
	const card = main(page).locator("img[srcset]").first();
	await card.scrollIntoViewIfNeeded();
	await expect
		.poll(() => card.evaluate((image: HTMLImageElement) => image.naturalWidth))
		.toBeGreaterThan(0);
	const other = await card.evaluate(async (image: HTMLImageElement) => {
		const { status } = await fetch(image.srcset.split(" ")[0]);
		return status;
	});
	expect(other).toBe(200);

	await page.goto("/releases/harbor/");
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Harbor");
	await expect(main(page).getByRole("button", { name: "Play Harbor" })).toBeDisabled();
	expect(await savedSongs(page)).toEqual([]);
});

test("without a network albums are shown but do not open", async ({ page, context }) => {
	await page.goto("/photo/");
	await pagesSaved(page);
	const album = main(page).getByRole("link", { name: "Pier Night" });
	const note = main(page).getByText("You are offline");
	await expect(album).toBeEnabled();
	await expect(note).toBeHidden();

	await context.setOffline(true);
	await page.reload();
	await expect(note).toBeVisible();
	await expect(album).toBeDisabled();
	await expect
		.poll(() => album.locator("img").evaluate((image: HTMLImageElement) => image.naturalWidth))
		.toBeGreaterThan(0);
	await album.click({ force: true });
	await expect(page).toHaveURL("/photo/");

	await page.goto("/photo/pier-night/");
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("No connection");

	await page.goBack();
	await context.setOffline(false);
	await expect(note).toBeHidden();
	await album.click();
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pier Night");
});

test("only saved songs go through the service worker", async ({ page }) => {
	// Sees only what does not go through the worker.
	const past: string[] = [];
	await page.route("**/audio/**", async (route) => {
		past.push(new URL(route.request().url()).pathname);
		await route.continue();
	});
	await saveHarbor(page);
	await page.goto("/releases/lone-star/");
	await main(page).getByRole("button", { name: "Play Lone Star" }).first().click();
	await waitForSound(page);
	expect(past.some((path) => path.includes("lone-star"))).toBe(true);

	await page.goto("/releases/harbor/");
	await main(page).getByRole("button", { name: "Play Salt Wind" }).click();
	await waitForSound(page);
	expect(await src(page)).toBe("/audio/harbor-2.mp4");
	expect(past).not.toContain("/audio/harbor-2.mp4");
});

test("a song goes on from the copy when the network is lost after saving", async ({ page }) => {
	await page.goto("/releases/harbor/");
	await main(page).getByRole("button", { name: "Play Harbor" }).click();
	await waitForSound(page);
	await main(page).getByRole("button", { name: "Save Harbor to listen offline" }).click();
	await expect(
		main(page).getByRole("button", { name: "Remove Harbor from offline" }),
	).toBeVisible();
	await jumpTo(page, 6);
	await page.evaluate(() => window.probe.audio.dispatchEvent(new Event("error")));
	await expect.poll(() => page.evaluate(() => window.probe.audio.src)).toContain("#saved");
	await expect.poll(() => playhead(page)).toBeGreaterThan(6.1);
});

test("a release removed while another one is being saved does not take its songs", async ({
	page,
	context,
}) => {
	let release = () => {};
	const held = new Promise<void>((resolve) => {
		release = resolve;
	});
	await saveHarbor(page);
	await context.route("**/audio/lone-star.*", async (route) => {
		await held;
		await route.continue();
	});
	await page.getByRole("navigation").getByRole("link", { name: "Releases" }).click();
	await main(page).getByRole("button", { name: "Save Lone Star to listen offline" }).click();
	await main(page).getByRole("button", { name: "Remove Harbor from offline" }).click();
	await expect.poll(() => savedSongs(page)).toEqual([]);
	release();
	await expect(
		main(page).getByRole("button", { name: "Remove Lone Star from offline" }),
	).toBeVisible();
	expect(await savedSongs(page)).toHaveLength(1);
});

test("a saved release gets its new files when they are replaced", async ({ page }) => {
	await saveHarbor(page);
	const songs = await savedSongs(page);
	await page.evaluate(async () => {
		const music = await caches.open("music");
		await music.delete("/audio/harbor-1.mp4");
		await music.put("/audio/harbor-1-before.mp4", new Response("old"));
	});
	await page.reload();
	await expect(
		main(page).getByRole("button", { name: "Remove Harbor from offline" }),
	).toBeVisible();
	await expect.poll(async () => (await savedSongs(page)).sort()).toEqual(songs.sort());
});

test("Safari on an iPhone asks before the first release is saved", async ({ page }) => {
	await page.addInitScript(() => {
		Object.defineProperty(navigator, "standalone", { value: false });
	});
	await page.goto("/releases/harbor/");
	const save = main(page).getByRole("button", { name: "Save Harbor to listen offline" });
	const note = main(page).getByText("Add this site to your Home Screen first");
	await save.click();
	await expect(note).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(note).toBeHidden();
	await expect(save).toBeVisible();
	expect(await savedSongs(page)).toEqual([]);

	await save.click();
	await main(page).getByRole("button", { name: "Save here anyway" }).click();
	await expect(note).toBeHidden();
	await expect(
		main(page).getByRole("button", { name: "Remove Harbor from offline" }),
	).toBeVisible();

	// The choice is made, so the next release is saved at once.
	await page.goto("/releases/lone-star/");
	await main(page).getByRole("button", { name: "Save Lone Star to listen offline" }).click();
	await expect(
		main(page).getByRole("button", { name: "Remove Lone Star from offline" }),
	).toBeVisible();
});
