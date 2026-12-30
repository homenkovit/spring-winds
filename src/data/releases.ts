import { publicDir } from "astro:config/server";
import { getCollection } from "astro:content";
import { readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type { CatalogRelease } from "../player/catalog";
import { assembleReleases, checkContentFiles } from "./assemble";
import { band } from "./band";
import { contentDir } from "./content-dir";

const listFiles = (folder: string) =>
	readdirSync(folder, { recursive: true, withFileTypes: true })
		.filter((entry) => !entry.isDirectory())
		.map((entry) => relative(folder, join(entry.parentPath, entry.name)).replaceAll(sep, "/"));

// Here because every page is built from this module, so the check cannot be missed.
checkContentFiles(listFiles(contentDir));

export const releases = assembleReleases(
	await getCollection("releases"),
	await getCollection("tracks"),
);

// Compared with the listing, because on a Mac existsSync accepts a name in the wrong letter case,
// and the hosting does not.
const audioFiles = new Set(
	listFiles(fileURLToPath(new URL("audio", publicDir))).map((path) => `/audio/${path}`),
);
function checkAudioFiles(owner: string, paths: (string | undefined)[]) {
	for (const path of paths) {
		if (path && !audioFiles.has(path)) {
			throw new Error(`${owner}: there is no file public${path}. Letter case matters.`);
		}
	}
}
for (const { slug, archives, tracks } of releases) {
	checkAudioFiles(`Release "${slug}"`, [archives?.mp3, archives?.flac]);
	for (const { id, audio, flac } of tracks) checkAudioFiles(`Track "${id}"`, [audio, flac]);
}

export const lyrics: Record<string, string> = Object.fromEntries(
	releases.flatMap(({ tracks }) => tracks.map((track) => [track.id, track.lyrics])),
);

export const catalogRelease = (release: (typeof releases)[number]): CatalogRelease => ({
	slug: release.slug,
	title: release.title,
	artist: band.name,
	kind: release.kind,
	year: release.date.slice(0, 4),
	url: `/releases/${release.slug}/`,
	links: [
		{ label: "Add to Apple Music", href: release.appleMusic },
		{ label: "Add to Spotify", href: release.spotify },
	].flatMap(({ label, href }) => (href ? [{ label, href }] : [])),
	cover: { src: release.cover.src, size: release.cover.width },
	archives: release.archives,
	tracks: release.tracks.map(({ id, title, audio, flac, duration, language, lyrics }) => ({
		id,
		title,
		src: audio,
		flac,
		duration,
		language,
		lyricsUrl: lyrics === "" ? undefined : `/lyrics/${id}.txt`,
	})),
});

export const catalog = releases.map(catalogRelease);
