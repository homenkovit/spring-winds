import { expect, type Page, test } from "@playwright/test";

const SITE = "https://springwinds.band";
const meta = (page: Page, name: string) =>
	page.locator(`meta[property="${name}"], meta[name="${name}"]`).getAttribute("content");

test("the sitemap has every page that links lead to, under its canonical address", async ({
	page,
	request,
}) => {
	expect(await (await request.get("/robots.txt")).text()).toContain(`${SITE}/sitemap.xml`);
	const sitemap = await (await request.get("/sitemap.xml")).text();
	const listed = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, address]) => address);

	const found = new Set(["/"]);
	for (const path of found) {
		await page.goto(path);
		await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", SITE + path);
		const links = await page
			.locator("a[href^='/']:not([download])")
			.evaluateAll((all) => all.map((link) => (link as HTMLAnchorElement).pathname));
		for (const link of links) found.add(link);
	}
	expect(listed.toSorted()).toEqual([...found].map((path) => SITE + path).toSorted());
});

test("a link to a release or an album shows its picture", async ({ page, request }) => {
	for (const [path, title, alt, card] of [
		["/releases/harbor/", "Harbor – Spring Winds", "Cover of Harbor", "summary"],
		["/photo/pier-night/", "Pier Night – Spring Winds", "The stage", "summary_large_image"],
		["/", "Spring Winds", "Cover of Lone Star", "summary"],
	]) {
		await page.goto(path);
		expect(await meta(page, "og:title")).toBe(title);
		expect(await meta(page, "og:image:alt")).toBe(alt);
		expect(await meta(page, "twitter:card")).toBe(card);
		const image = await meta(page, "og:image");
		expect(image).toMatch(new RegExp(`^${SITE}/.*\\.jpg$`));
		const response = await request.get(new URL(image ?? "").pathname);
		expect(response.headers()["content-type"]).toBe("image/jpeg");
	}
});

test("a wrong address answers with a page of the site that search engines skip", async ({
	page,
}) => {
	const response = await page.goto("/no-such-page/");
	expect(response?.status()).toBe(404);
	expect(await meta(page, "robots")).toBe("noindex");
	await page.getByRole("main").getByRole("link", { name: "Lone Star" }).click();
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Lone Star");
});
