import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";
import { listFolder } from "../data/list-folder.ts";

/** What the browser saves, so that the site opens without a network. */
export interface FileList {
	/** Changes with the contents of any file. */
	version: string;
	files: string[];
}

export const listOfflineFiles = (): AstroIntegration => ({
	name: "list-offline-files",
	hooks: {
		"astro:build:done": ({ dir }) => {
			const folder = fileURLToPath(dir);
			const built = listFolder(folder).map((path) => `/${path}`);
			const list = offlineFiles(built, (path) => readFileSync(join(folder, path)));
			writeFileSync(join(folder, "offline-files.json"), JSON.stringify(list));
		},
	},
});

/**
 * Without what only messengers and search engines read, and with one size of each picture, the
 * widest in its srcset. The service worker shows it in place of the others.
 */
const shownPart = (html: string) =>
	html
		.replace(/<meta[^>]*>|<script type="application\/ld\+json">.*?<\/script>/gs, "")
		.replace(/<img[^>]*\ssrcset="([^"]*)"[^>]*>/g, (_, sizes: string) => widest(sizes));

const widest = (srcset: string) =>
	srcset
		.split(", ")
		.map((candidate) => candidate.split(" "))
		.sort(([, a], [, b]) => Number.parseFloat(b) - Number.parseFloat(a))[0][0];

export function offlineFiles(built: string[], read: (path: string) => Buffer): FileList {
	// Photos are heavy, and without a network the page /offline/ stands in for the albums.
	const pages = built.filter(
		(path) => path.endsWith("/index.html") && !/^\/photo\/.+\/index\.html$/.test(path),
	);
	const html = pages.map((path) => shownPart(read(path).toString())).join("\n");
	const files = built.filter(
		(path) =>
			/^\/lyrics\//.test(path) ||
			// Scripts and styles also load each other, and fonts.
			/^\/_astro\/.*\.(js|css|woff2)$/.test(path) ||
			// Songs and downloads are not here: releases are saved one by one. Nor is the RSS feed, which
			// every page links to: an old one is of no use.
			(!/\.(html|xml|mp3|mp4|flac|wav|zip)$/.test(path) && html.includes(path)),
	);
	const all = [...pages, ...files].sort();
	const hash = createHash("sha256");
	for (const path of all) hash.update(path).update(read(path));
	return {
		version: hash.digest("hex").slice(0, 12),
		files: all.map((path) => path.replace(/index\.html$/, "")),
	};
}
