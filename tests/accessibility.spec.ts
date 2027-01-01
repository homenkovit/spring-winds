import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

async function expectAccessible(page: Page) {
	const { violations } = await new AxeBuilder({ page })
		// The strip of photos: the arrow keys turn them over wherever the focus is.
		.exclude("[data-strip]")
		// It counts the number of a song, "1 Low Tide", as a part of its name.
		.disableRules("label-content-name-mismatch")
		.analyze();
	const found = violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)]);
	expect(found).toEqual([]);
}

const player = (page: Page) => page.getByRole("region", { name: "Player" });

// Colours in the middle of an animation are not the ones the visitor reads.
test.use({ contextOptions: { reducedMotion: "reduce" } });

for (const [width, height] of [
	[1440, 900],
	[375, 740],
]) {
	test.describe(`at ${width}×${height}`, () => {
		test.use({ viewport: { width, height } });

		for (const path of [
			"/",
			"/releases/",
			"/releases/harbor/",
			"/releases/lone-star/",
			"/photo/",
			"/photo/pier-night/",
			"/photo/pier-night/#singer",
			"/rss/",
			"/no-such-page/",
		]) {
			test(`${path} has no accessibility errors`, async ({ page }) => {
				await page.goto(path);
				await expect(player(page).locator("[data-title]")).toHaveText("Lone Star");
				await expectAccessible(page);
			});
		}

		test("the menu of other platforms has no accessibility errors", async ({ page }) => {
			await page.goto("/");
			await page.getByRole("button", { name: "more platforms" }).click();
			await expect(page.getByRole("link", { name: "Instagram" })).toBeVisible();
			await expectAccessible(page);
		});

		test("the current song and the player's windows have no accessibility errors", async ({
			page,
		}) => {
			await page.goto("/releases/harbor/");
			const main = page.getByRole("main");
			await main.getByRole("button", { name: "Play Old Pier" }).click();
			await main.getByRole("button", { name: "Lyrics of Old Pier" }).click();
			await expectAccessible(page);

			if (width < 1100) {
				await player(page).locator("[data-now]").click();
				await expectAccessible(page);
			}
			await player(page).getByRole("button", { name: "Lyrics", exact: true }).click();
			await expect(page.getByRole("dialog", { name: "Lyrics" })).toBeVisible();
			await expect(page.locator("[data-lyrics]")).toHaveAttribute("lang", "ru");
			await expectAccessible(page);
			await page.keyboard.press("Escape");

			if (width < 1100) await player(page).locator("[data-now]").click();
			await player(page).getByRole("button", { name: "Open releases" }).click();
			await expect(page.getByRole("dialog", { name: "Releases" })).toBeVisible();
			await expectAccessible(page);
		});
	});
}

test("the first Tab leads past the header, also after navigation", async ({ page }) => {
	await page.goto("/");
	await page.getByRole("banner").getByRole("link", { name: "Releases" }).click();
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Releases");
	await page.keyboard.press("Tab");
	const skip = page.getByRole("link", { name: "Skip to content" });
	await expect(skip).toBeFocused();
	await expect(skip).toBeInViewport({ ratio: 1 });
	await page.keyboard.press("Enter");
	await page.keyboard.press("Tab");
	await expect(page.getByRole("main").getByRole("button", { name: "Shuffle all" })).toBeFocused();
});

test("screen readers hear which photo is open and what the player's button does", async ({
	page,
}) => {
	await page.goto("/photo/pier-night/#stage");
	const status = page.getByRole("dialog").getByRole("status");
	await expect(status).toHaveText("The stage, 1 of 5");
	await page.keyboard.press("ArrowRight");
	await expect(status).toHaveText("The singer, 2 of 5");
	await page.keyboard.press("Escape");
	await expect(page.locator("[data-announcement]")).toBeEmpty();

	const now = player(page).getByRole("button", { name: "Lone Star Open the release" });
	await expect(now).toBeVisible();
	await page.setViewportSize({ width: 375, height: 740 });
	await expect(
		player(page).getByRole("button", { name: "Lone Star Open the player" }),
	).toBeVisible();

	// From the song's screen the same button opens the release, and from there it leads back.
	const button = player(page).locator("[data-now]");
	await button.click();
	await expect(button).toContainText("Open the release");
	await button.click();
	await expect(page.getByRole("dialog", { name: "Releases" })).toBeVisible();
	await expect(button).toContainText("Open the player");
	await expect(button).toHaveAttribute("aria-expanded", "false");
});
