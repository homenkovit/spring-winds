import assert from "node:assert/strict";
import { test } from "node:test";
import { offlineFiles } from "./list-files.ts";

const site = (changes: Record<string, string> = {}) => {
	const contents: Record<string, string> = {
		"/index.html": '<img src="/_astro/cover.jpg"><a href="/audio/song.mp3"><a href="/rss.xml">',
		"/releases/sway/index.html": "",
		"/photo/index.html": "",
		"/photo/pier/index.html": '<img src="/_astro/photo.webp">',
		"/404.html": "",
		"/_astro/cover.jpg": "cover",
		"/_astro/photo.webp": "photo",
		"/_astro/lazy.js": "script",
		"/lyrics/sway/01.txt": "words",
		"/audio/song.mp3": "song",
		"/robots.txt": "",
		"/rss.xml": "",
		"/rss.css": "",
		...changes,
	};
	return offlineFiles(Object.keys(contents), (path) => Buffer.from(contents[path]));
};

test("pages are listed with what they show, without albums and songs", () => {
	assert.deepEqual(site().files, [
		"/_astro/cover.jpg",
		"/_astro/lazy.js",
		"/",
		"/lyrics/sway/01.txt",
		"/photo/",
		"/releases/sway/",
	]);
});

test("of a picture with several sizes only the widest is listed, and pictures for messengers are not", () => {
	const { files } = site({
		"/index.html": `
			<meta property="og:image" content="https://band.example/_astro/preview.jpg">
			<script type="application/ld+json">{"image":"/_astro/preview.jpg"}</script>
			<img src="/_astro/card.A_o.webp" srcset="/_astro/card.A_s.webp 180w, /_astro/card.A_l.webp 540w">`,
		"/_astro/preview.jpg": "",
		"/_astro/card.A_o.webp": "",
		"/_astro/card.A_s.webp": "",
		"/_astro/card.A_l.webp": "",
	});
	assert.deepEqual(
		files.filter((path) => /preview|card/.test(path)),
		["/_astro/card.A_l.webp"],
	);
});

test("the version changes only with what is saved", () => {
	assert.equal(site().version, site({ "/_astro/photo.webp": "another photo" }).version);
	assert.notEqual(site().version, site({ "/lyrics/sway/01.txt": "other words" }).version);
});
