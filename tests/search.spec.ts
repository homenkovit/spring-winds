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

test("a link to a page shows its picture", async ({ page, request }) => {
	for (const [path, title, alt, card] of [
		["/releases/harbor/", "Harbor – Spring Winds", "Cover of Harbor", "summary"],
		["/photo/pier-night/", "Pier Night – Spring Winds", "The stage", "summary_large_image"],
		["/", "Spring Winds", "Spring Winds on stage", "summary_large_image"],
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

test("the RSS feed has what the home page shows, with full addresses that lead to it", async ({
	page,
	request,
}) => {
	await page.goto("/");
	const address = await page
		.locator('link[rel="alternate"][type="application/rss+xml"]')
		.getAttribute("href");
	expect(address).toBe("/rss.xml");
	const text = await (await request.get("/rss.xml")).text();
	const items = await page.evaluate((xml) => {
		const feed = new DOMParser().parseFromString(xml, "text/xml");
		return [...feed.querySelectorAll("item")].map((item) => {
			const read = (name: string) => item.querySelector(name)?.textContent;
			return [read("title"), read("link"), read("pubDate"), read("description")];
		});
	}, text);

	expect(items.map((item) => item.slice(0, 3))).toEqual([
		[undefined, `${SITE}/#news-newest`, "Sat, 01 May 2021 00:00:00 GMT"],
		["Lone Star (Single)", `${SITE}/releases/lone-star/`, "Sat, 01 May 2021 00:00:00 GMT"],
		["Night Show #12", `${SITE}/#news-older`, "Mon, 01 Feb 2021 00:00:00 GMT"],
		["Harbor (EP)", `${SITE}/releases/harbor/`, "Fri, 01 May 2020 00:00:00 GMT"],
		["Old Pier (Single)", `${SITE}/#single-old-pier`, "Sun, 01 Mar 2020 00:00:00 GMT"],
	]);
	const style = text.match(/<\?xml-stylesheet type="text\/css" href="(.*?)"\?>/)?.[1];
	expect((await request.get(style ?? "")).headers()["content-type"]).toContain("text/css");

	expect(items[0][3]).toContain(`<a href="${SITE}/releases/lone-star/">here</a>`);
	expect(items[4][3]).toContain("<p>Our first song.</p>");

	for (const [, link, , description] of items) {
		const { pathname, hash } = new URL(link ?? "");
		expect((await request.get(pathname)).ok()).toBe(true);
		if (hash) await expect(page.locator(`[id="${hash.slice(1)}"]`)).toBeVisible();
		for (const [, source] of description?.matchAll(/src="(.*?)"/g) ?? []) {
			expect(source).toContain(`${SITE}/`);
			expect((await request.get(new URL(source).pathname)).ok()).toBe(true);
		}
	}
});
