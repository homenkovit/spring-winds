// Placeholder catalogue for the player prototype: titles come from the mockups, the audio is
// synthetic tones. Content files will replace this module.

export interface Track {
	id: string;
	title: string;
	src: string;
	/** Seconds. Shown until the browser has read the real duration. */
	duration: number;
	release: Release;
}

export interface Release {
	slug: string;
	title: string;
	kind: "Single" | "EP" | "Album";
	/** ISO date. When a release ends, the next older one plays. */
	date: string;
	cover: string;
	tracks: Track[];
}

const TEST_DURATION = 20;

function defineRelease(info: Omit<Release, "tracks">, titles: string[]): Release {
	const release: Release = { ...info, tracks: [] };
	release.tracks = titles.map((title, index) => ({
		id: `${info.slug}-${index + 1}`,
		title,
		src: `/audio/test/${info.slug}-${index + 1}.mp3`,
		duration: TEST_DURATION,
		release,
	}));
	return release;
}

/** Newest first. */
export const releases: Release[] = [
	defineRelease(
		{ slug: "sway", title: "Sway", kind: "EP", date: "2019-01-01", cover: "/covers/sway.jpg" },
		[
			"Taste of Dust",
			"Never Regret",
			"Chasing Tomorrow",
			"Laugh and Cry",
			"The Places You Walk",
			"Worlds Collapsed",
		],
	),
	defineRelease(
		{
			slug: "alpine-vic",
			title: "Alpine Vic",
			kind: "Single",
			date: "2020-01-01",
			cover: "/covers/alpine-vic.jpg",
		},
		["Alpine Vic"],
	),
].sort((a, b) => b.date.localeCompare(a.date));

export const allTracks: Track[] = releases.flatMap((release) => release.tracks);

const tracksById = new Map(allTracks.map((track) => [track.id, track]));

export function findTrack(id: string | undefined): Track | undefined {
	return id === undefined ? undefined : tracksById.get(id);
}

export function findRelease(slug: string | undefined): Release | undefined {
	return releases.find((release) => release.slug === slug);
}

/** The next older release. */
export function olderRelease(slug: string): Release | undefined {
	const index = releases.findIndex((release) => release.slug === slug);
	return index === -1 ? undefined : releases[index + 1];
}
