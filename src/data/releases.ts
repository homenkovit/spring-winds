// The releases, for pages. Runs only at build time: the player in the browser gets its part of
// this through the catalogue that BaseLayout puts into every page.

import { getCollection } from "astro:content";
import { readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import type { CatalogRelease } from "../player/catalog";
import { assembleReleases, checkContentFiles } from "./assemble";

/** Every file under the folder, as paths relative to it, spelled as they are on the disk. */
const listFiles = (folder: string) =>
	readdirSync(folder, { recursive: true, withFileTypes: true })
		.filter((entry) => !entry.isDirectory())
		.map((entry) => relative(folder, join(entry.parentPath, entry.name)).replaceAll(sep, "/"));

// Here because every page is built from this module, so the check cannot be missed.
checkContentFiles(listFiles("src/content"));

export const releases = assembleReleases(
	await getCollection("releases"),
	await getCollection("tracks"),
);

export type Release = (typeof releases)[number];

// Compared with the listing, because on a Mac existsSync accepts a name in the wrong letter case,
// and the hosting does not.
const audioFiles = new Set(listFiles("public/audio").map((path) => `/audio/${path}`));
for (const { id, audio } of releases.flatMap((release) => release.tracks)) {
	if (!audioFiles.has(audio)) {
		throw new Error(`Track "${id}": there is no file public${audio}. Letter case matters.`);
	}
}

export const catalog: CatalogRelease[] = releases.map(({ slug, title, cover, tracks }) => ({
	slug,
	title,
	cover: { src: cover.src, size: cover.width },
	tracks: tracks.map(({ id, title, audio, duration }) => ({ id, title, src: audio, duration })),
}));
