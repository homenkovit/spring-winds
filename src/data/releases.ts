import { publicDir } from "astro:config/server";
import { getCollection } from "astro:content";
import { existsSync, readdirSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type { CatalogRelease } from "../player/catalog";
import type { Downloads } from "../player/format";
import { assembleReleases, checkContentFiles, type TrackAudio } from "./assemble";
import { band } from "./band";
import { contentDir } from "./content-dir";
import { RECORDINGS } from "./recordings";

const AUDIO_STORAGE = "https://audio.springwinds.band";

const listFiles = (folder: string) =>
	readdirSync(folder, { recursive: true, withFileTypes: true })
		.filter((entry) => !entry.isDirectory())
		.map((entry) => relative(folder, join(entry.parentPath, entry.name)).replaceAll(sep, "/"));

// Here because every page is built from this module, so the check cannot be missed.
checkContentFiles(listFiles(contentDir));

export const releases = assembleReleases(
	await getCollection("releases"),
	await getCollection("tracks"),
	await getCollection("audio"),
);

// Compared with the listing, because on a Mac existsSync accepts a name in the wrong letter case,
// and the hosting does not.
const audioFolder = fileURLToPath(new URL("audio", publicDir));
const audioFiles = new Set(
	existsSync(audioFolder) ? listFiles(audioFolder).map((path) => `/audio/${path}`) : [],
);

for (const { slug, notUploaded } of releases) {
	if (notUploaded && !import.meta.env.DEV) {
		throw new Error(
			`Release "${slug}": its audio is not in the storage. Run "pnpm music" without --no-upload.`,
		);
	}
}

/** Files of the site itself start with "/". The others are in the storage. */
function audioUrl(path: string) {
	if (path.startsWith("/")) {
		if (audioFiles.has(path)) return path;
		throw new Error(`There is no file public${path}. Letter case matters.`);
	}
	const local = resolve(RECORDINGS, path);
	// The development server's own address for a file outside "public".
	if (import.meta.env.DEV && existsSync(local)) return `/@fs${local}`;
	return `${AUDIO_STORAGE}/${path}`;
}

const sources = ({ opus, mp3 }: TrackAudio) => [
	// Safari knows Opus in MP4 only with the capital letter. The others take both.
	{ src: audioUrl(opus), type: 'audio/mp4; codecs="Opus"' },
	{ src: audioUrl(mp3), type: "audio/mpeg" },
];

const downloads = ({ mp3, flac, wav }: Downloads): Downloads => ({
	mp3: audioUrl(mp3),
	flac: audioUrl(flac),
	wav: audioUrl(wav),
});

export const lyrics: Record<string, string> = Object.fromEntries(
	releases.flatMap(({ tracks }) => tracks.map((track) => [track.id, track.lyrics])),
);

export const platformLinks = ({ spotify, appleMusic }: { spotify?: string; appleMusic?: string }) =>
	[
		{ label: "Add to Apple Music", href: appleMusic },
		{ label: "Add to Spotify", href: spotify },
	].flatMap(({ label, href }) => (href ? [{ label, href }] : []));

export const catalogRelease = (release: (typeof releases)[number]): CatalogRelease => ({
	slug: release.slug,
	title: release.title,
	artist: band.name,
	kind: release.kind,
	year: release.date.slice(0, 4),
	url: `/releases/${release.slug}/`,
	links: platformLinks(release),
	cover: { src: release.cover.src, size: release.cover.width },
	archives: release.archives && downloads(release.archives),
	tracks: release.tracks.map(({ id, title, audio, language, lyrics }) => ({
		id,
		title,
		sources: sources(audio),
		downloads: downloads(audio),
		duration: audio.duration,
		language,
		lyricsUrl: lyrics === "" ? undefined : `/lyrics/${id}.txt`,
	})),
});

export const catalog = releases.map(catalogRelease);
