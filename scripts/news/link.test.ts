import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { createServer, type RequestListener } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { text } from "node:stream/consumers";
import { type TestContext, test } from "node:test";
import { fileURLToPath } from "node:url";
import { parseFrontmatter } from "astro/markdown";

const SCRIPT = fileURLToPath(new URL("link.ts", import.meta.url));
const NEWS = '---\ndate: "2021-02-01"\n---\n\nOn air\n';
const TITLE = '<meta property="og:title" content="Show">';
const PAGE = `${TITLE}<meta property="og:image" content="/poster">`;
const JPG = await readFile(new URL("../../tests/site/content/news/older.jpg", import.meta.url));
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"><script>1</script></svg>';
const TOO_LARGE = " ".repeat(10 * 1024 * 1024 + 1);

async function serve(t: TestContext, answer: RequestListener) {
	const server = createServer(answer);
	await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
	t.after(() => server.close());
	return (server.address() as AddressInfo).port;
}

async function run(t: TestContext, url: string, news = NEWS) {
	const folder = await mkdtemp(join(tmpdir(), "news-link-"));
	t.after(() => rm(folder, { recursive: true }));
	const file = join(folder, "show.md");
	await writeFile(file, news);

	const command = spawn(process.execPath, [SCRIPT, file, url]);
	const code = new Promise((resolve) => command.on("close", resolve));
	const [errors] = await Promise.all([text(command.stderr), text(command.stdout)]);
	const saved = await readFile(file, "utf8");
	return {
		code: await code,
		errors,
		saved,
		link: parseFrontmatter(saved).frontmatter.link,
		files: (await readdir(folder)).sort(),
	};
}

test("a page that does not answer changes nothing", async (t) => {
	const port = await serve(t, (_, response) => response.writeHead(403).end());
	const { code, errors, saved } = await run(t, `http://127.0.0.1:${port}/`);
	assert.equal(code, 1);
	assert.match(errors, /answered 403\. Write the link by hand/);
	assert.equal(saved, NEWS);
});

test("news that have a link stay as they are, and no picture is left next to them", async (t) => {
	const port = await serve(t, ({ url }, response) => response.end(url === "/poster" ? JPG : PAGE));
	const linked = NEWS.replace("\n---\n", "\nlink: {}\n---\n");
	const { code, errors, saved, files } = await run(t, `http://127.0.0.1:${port}/`, linked);
	assert.equal(code, 1);
	assert.match(errors, /already has a link/);
	assert.equal(saved, linked);
	assert.deepEqual(files, ["show.md"]);
});

test("a page that is too large changes nothing", async (t) => {
	const port = await serve(t, (_, response) => response.end(PAGE + TOO_LARGE));
	const { code, errors, saved } = await run(t, `http://127.0.0.1:${port}/`);
	assert.equal(code, 1);
	assert.match(errors, /larger than 10 MB/);
	assert.equal(saved, NEWS);
});

for (const [name, status, picture, reason] of [
	["does not load", 404, "", /answered 404/],
	["is an SVG that is called a PNG", 200, SVG, /is "svg", which does not fit/],
	["is not a picture", 200, "<p>Log in</p>", /Could not process image metadata/],
	["is too large", 200, TOO_LARGE, /larger than 10 MB/],
] as const) {
	test(`a picture that ${name} leaves a card without it`, async (t) => {
		const port = await serve(t, ({ url }, response) => {
			if (url !== "/poster") return response.end(PAGE);
			response.writeHead(status, { "content-type": "image/png" }).end(picture);
		});
		const url = `http://127.0.0.1:${port}/`;
		const { code, errors, link, files } = await run(t, url);
		assert.equal(code, 0);
		assert.match(errors, reason);
		assert.deepEqual(link, { url, title: "Show", source: "127.0.0.1" });
		assert.deepEqual(files, ["show.md"]);
	});
}

test("after a redirect the name and the picture come from the last page", async (t) => {
	const radio = await serve(t, ({ url }, response) => response.end(url === "/poster" ? JPG : PAGE));
	const short = await serve(t, (_, response) =>
		response.writeHead(302, { location: `http://127.0.0.1:${radio}/show` }).end(),
	);
	const url = `http://localhost:${short}/abc`;
	const { code, link, files } = await run(t, url);
	assert.equal(code, 0);
	assert.deepEqual(link, { url, title: "Show", source: "127.0.0.1", image: "./show.jpg" });
	assert.deepEqual(files, ["show.jpg", "show.md"]);
});
