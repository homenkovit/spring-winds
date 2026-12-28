// What the player knows about the music. BaseLayout puts it into every page as JSON, so it is
// there before the first click, without a request. Each page brings its own copy, so a release
// published while the tab is open plays as soon as the visitor can see it.

export interface CatalogTrack {
	id: string;
	title: string;
	src: string;
	/** Seconds. Shown until the browser has read the real duration. */
	duration: number;
}

export interface CatalogRelease {
	slug: string;
	title: string;
	/** A square JPEG. */
	cover: { src: string; size: number };
	tracks: CatalogTrack[];
}

export interface Track extends CatalogTrack {
	release: CatalogRelease;
}

/** Newest first. */
export let releases: CatalogRelease[] = [];

export let allTracks: Track[] = [];

/** Never forgets a track: the queue may hold one that newer pages no longer have. */
const tracksById = new Map<string, Track>();

function readCatalog() {
	releases = JSON.parse(document.getElementById("catalog")?.textContent ?? "[]");
	allTracks = releases.flatMap((release) => release.tracks.map((track) => ({ ...track, release })));
	for (const track of allTracks) tracksById.set(track.id, track);
}

readCatalog();
document.addEventListener("astro:after-swap", readCatalog);

export function findTrack(id: string | undefined): Track | undefined {
	return id === undefined ? undefined : tracksById.get(id);
}

export function findRelease(slug: string | undefined): CatalogRelease | undefined {
	return releases.find((release) => release.slug === slug);
}

/** The next older release. */
export function olderRelease(slug: string): CatalogRelease | undefined {
	const index = releases.findIndex((release) => release.slug === slug);
	return index === -1 ? undefined : releases[index + 1];
}
