import { readFile, writeFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { imageMetadata } from "astro/assets/utils";
import { addLink, decodePage, readPage } from "./page.ts";

const USAGE = "Usage: pnpm news:link <news file> <address of the page>";
const FORMATS = ["jpg", "png", "webp", "avif"];
const MAX_MEGABYTES = 10;

async function load(address: string) {
	const { ok, status, body, headers, url } = await fetch(address, {
		signal: AbortSignal.timeout(20_000),
	});
	if (!ok) throw new Error(`${address} answered ${status}.`);

	const chunks: Uint8Array[] = [];
	let size = 0;
	for await (const chunk of body ?? []) {
		size += chunk.length;
		if (size > MAX_MEGABYTES * 1024 * 1024) {
			throw new Error(`${address} is larger than ${MAX_MEGABYTES} MB.`);
		}
		chunks.push(chunk);
	}
	return { url, bytes: Buffer.concat(chunks), type: headers.get("content-type") ?? "" };
}

async function loadPage(address: string) {
	const { url, bytes, type } = await load(address).catch((error: Error) => {
		throw new Error(`${error.message} Write the link by hand, as README.md shows.`);
	});
	return readPage(decodePage(bytes, type), url);
}

/** The format comes from the file itself: a server can call an SVG with a script a PNG. */
async function loadPicture(address: string) {
	const { bytes } = await load(address);
	const { format } = await imageMetadata(bytes, address);
	if (!FORMATS.includes(format)) {
		throw new Error(`The picture ${address} is "${format}", which does not fit.`);
	}
	return { format, bytes };
}

async function link() {
	const [file, url, ...extra] = process.argv.slice(2);
	if (!file || !url || extra.length > 0) throw new Error(USAGE);

	const news = await readFile(file, "utf8");
	const page = await loadPage(url);
	const picture = page.image
		? await loadPicture(page.image).catch((error: Error) => {
				console.warn(error.message);
				return undefined;
			})
		: undefined;
	const name = picture && `${basename(file, ".md")}.${picture.format}`;
	const linked = addLink(news, { url, ...page, image: name && `./${name}` });

	if (picture && name) await writeFile(join(dirname(file), name), picture.bytes);
	await writeFile(file, linked);
	console.log(`${page.title}\n${name ?? "Saved without a picture."}`);
}

link().catch((error: Error) => {
	console.error(error.message);
	process.exitCode = 1;
});
