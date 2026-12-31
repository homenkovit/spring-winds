import assert from "node:assert/strict";
import { test } from "node:test";
import { parseFrontmatter } from "astro/markdown";
import { addLink, decodePage, readPage } from "./page.ts";

const url = "https://www.radio.example/shows/1";

test("a page gives its title, its name and its picture", () => {
	const html = `
		<meta content="Loud &amp; Quiet &#8211; It&#x27;s > all" property="og:title">
		<meta property='og:site_name' content='Radio "One"'/>
		<meta property="og:image" content="/poster.jpg?a=1&amp;b=2" />`;
	assert.deepEqual(readPage(html, url), {
		title: "Loud & Quiet – It's > all",
		source: 'Radio "One"',
		image: "https://www.radio.example/poster.jpg?a=1&b=2",
	});
});

test("a page without a name goes by its address, and one without a title is an error", () => {
	const page = readPage('<meta property="og:title" content="Show">', url);
	assert.deepEqual(page, { title: "Show", source: "radio.example", image: undefined });
	assert.throws(() => readPage("<title>Just a moment...</title>", url), /does not say its title/);
});

test("values without quotes, names of quotes and dashes, and codes of old pages are read", () => {
	const html = `
		<meta property=og:title content="It&rsquo;s A &ndash; B, it&#146;s &#x96; &laquo;C&raquo; &unknown;">
		<meta property=og:site_name content=Radio>`;
	assert.deepEqual(readPage(html, url), {
		title: "It’s A – B, it’s – «C» &unknown;",
		source: "Radio",
		image: undefined,
	});
});

test("a page is read in the encoding that it or its server names", () => {
	const hello = Uint8Array.of(0xcf, 0xf0, 0xe8, 0xe2, 0xe5, 0xf2);
	const page = (head: string) => Buffer.concat([Buffer.from(head), hello]);
	assert.equal(decodePage(hello, "text/html; charset=windows-1251"), "Привет");
	assert.match(decodePage(page('<meta charset="windows-1251">'), "text/html"), /Привет$/);
	const old = '<meta http-equiv="Content-Type" content="text/html; charset=windows-1251">';
	assert.match(decodePage(page(old), "text/html"), /Привет$/);
	assert.equal(decodePage(Buffer.from("Привет"), "text/html"), "Привет");
});

test("the link goes into the fields of the news, and the text stays", () => {
	const news = '---\ndate: "2021-02-01"\n---\n\nOn air ---\n---\n';
	const link = { url, title: 'Show: "One" #1', source: "Radio" };
	const { frontmatter, content } = parseFrontmatter(addLink(news, link));
	assert.deepEqual(frontmatter, { date: "2021-02-01", link });
	assert.equal(content.trim(), "On air ---\n---");
	assert.throws(() => addLink(addLink(news, link), link), /already has a link/);
	assert.throws(() => addLink("On air", link), /must start with/);
	assert.throws(() => addLink(`On air\n${news}`, link), /must start with/);
});
