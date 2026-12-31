import { atom } from "nanostores";
import type { Downloads } from "./format.ts";

export interface CatalogTrack {
	id: string;
	title: string;
	/** The same song in several formats, the best first. The last one is for every browser. */
	sources: { src: string; type: string }[];
	downloads: Downloads;
	lyricsUrl?: string;
	/** Of the lyrics, when it is not the language of the page. */
	language?: string;
	duration: number;
}

export interface CatalogRelease {
	slug: string;
	title: string;
	artist: string;
	kind: string;
	year: string;
	url: string;
	links: { label: string; href: string }[];
	/** A square JPEG. */
	cover: { src: string; size: number };
	/** ZIP files with the whole release. A single has none. */
	archives?: Downloads;
	tracks: CatalogTrack[];
}

export interface Track extends CatalogTrack {
	release: CatalogRelease;
}

/** Newest first. */
export const $releases = atom<CatalogRelease[]>([]);

/** Never forgets a track: the queue may hold one that newer pages no longer have. */
const tracksById = new Map<string, Track>();

/** Only for player.ts. */
export function setCatalog(newestFirst: CatalogRelease[]) {
	for (const release of newestFirst) {
		for (const track of release.tracks) tracksById.set(track.id, { ...track, release });
	}
	$releases.set(newestFirst);
}

export function findTrack(id: string | undefined): Track | undefined {
	return id === undefined ? undefined : tracksById.get(id);
}

export function findRelease(slug: string | undefined): CatalogRelease | undefined {
	return $releases.get().find((release) => release.slug === slug);
}

export function olderRelease(slug: string): CatalogRelease | undefined {
	const releases = $releases.get();
	const index = releases.findIndex((release) => release.slug === slug);
	return index === -1 ? undefined : releases[index + 1];
}
