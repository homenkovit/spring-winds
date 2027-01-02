import type { Downloads } from "../player/format.ts";
import { parseLyrics } from "../player/lyrics.ts";

export interface TrackEntry {
	id: string;
	body?: string;
	data: { title: string; language?: string };
}

export interface TrackAudio extends Downloads {
	duration: number;
	opus: string;
}

/** What `pnpm music` has written about a release. Tracks are under their file names. */
export interface ReleaseAudio {
	notUploaded?: true;
	tracks: Record<string, TrackAudio>;
	archives?: Downloads;
}

export interface AudioEntry {
	id: string;
	data: ReleaseAudio;
}

export interface ReleaseEntry {
	id: string;
	data: {
		title: string;
		kind: "Single" | "EP" | "Album";
		date: string;
		cover: CoverImage;
		spotify?: string;
		appleMusic?: string;
		announcement?: string;
	};
}

export interface NewsEntry {
	id: string;
	body?: string;
	data: { date: string };
}

export interface AlbumEntry {
	id: string;
	data: { date: string; photos: { name: string }[] };
}

export interface CoverImage {
	src: string;
	width: number;
	height: number;
	format: string;
}

/** The collections skip anything else without a word. */
const CONTENT_FILES: Record<string, { allowed: RegExp; holds: string }> = {
	releases: {
		allowed: /^[^/]+\/([^/]+\.(md|ya?ml|jpe?g)|audio\.json)$/,
		holds: "a folder per release with release.yaml, a .jpg cover, .md tracks and audio.json",
	},
	singles: {
		allowed: /^[^/]+\/[^/]+\.(ya?ml|jpe?g)$/,
		holds: "a folder per single with single.yaml and a .jpg cover",
	},
	news: {
		allowed: /\.(md|jpe?g|png|webp|avif)$/,
		holds: ".md files and pictures",
	},
	photos: {
		allowed: /^[^/]+\/[^/]+\.(ya?ml|jpe?g|png|webp|avif)$/,
		holds: "a folder per album with album.yaml and pictures",
	},
};

export function checkContentFiles(paths: string[]) {
	const visible = paths.filter((path) => !path.split("/").some((part) => part.startsWith(".")));

	for (const path of visible) {
		const [collection, ...rest] = path.split("/");
		const rule = CONTENT_FILES[collection];
		if (!rule) throw new Error(`File "${path}" does not belong in src/content.`);
		if (!rule.allowed.test(rest.join("/"))) {
			throw new Error(
				`File "${path}" does not belong there. "${collection}" holds ${rule.holds}, with extensions in lower case.`,
			);
		}
		if (collection === "news") continue;

		const folder = `${collection}/${rest[0]}/`;
		if (!visible.some((other) => other.startsWith(folder) && /\.ya?ml$/.test(other))) {
			throw new Error(`Folder "${folder}" has no .yaml file that describes it.`);
		}
	}
}

function checkFolderName(owner: string, name: string) {
	if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) {
		throw new Error(
			`${owner} "${name}": the folder name is the address, so use a-z, 0-9 and "-" only.`,
		);
	}
}

export function assembleReleases(
	releases: ReleaseEntry[],
	tracks: TrackEntry[],
	audio: AudioEntry[],
) {
	for (const { id } of tracks) {
		const folder = id.split("/")[0];
		if (!releases.some((release) => release.id === folder)) {
			throw new Error(`Track "${id}": there is no release.yaml in its folder.`);
		}
	}

	return releases
		.map(({ id, data }) => {
			checkFolderName("Release", id);
			checkCover(id, data.cover);
			const own = releaseTracks(id, tracks);
			const recorded = releaseAudio(id, own, audio);
			return {
				slug: id,
				...data,
				notUploaded: recorded.notUploaded,
				archives: recorded.archives,
				tracks: own.map((track) => ({ ...track, audio: recorded.tracks[fileName(track.id)] })),
			};
		})
		.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
}

export function checkCover(
	slug: string,
	{ width, height, format }: Pick<CoverImage, "width" | "height" | "format">,
) {
	if (width !== height || format !== "jpg") {
		throw new Error(
			`"${slug}": the cover must be a square JPEG, not ${width}×${height} ${format}.`,
		);
	}
}

/** Without the folder of the release. */
export const fileName = (trackId: string) => trackId.slice(trackId.indexOf("/") + 1);

function releaseAudio(slug: string, tracks: { id: string }[], entries: AudioEntry[]) {
	const audio = entries.find(({ id }) => id === slug)?.data;
	const written = Object.keys(audio?.tracks ?? {}).sort();
	const expected = tracks.map(({ id }) => fileName(id)).sort();
	if (!audio || written.join() !== expected.join() || (tracks.length > 1 && !audio.archives)) {
		throw new Error(
			`Release "${slug}": its audio.json does not match its tracks. Run "pnpm music" for it again.`,
		);
	}
	return audio;
}

export function releaseTracks(slug: string, tracks: TrackEntry[]) {
	const own = tracks
		.filter(({ id }) => id.startsWith(`${slug}/`))
		.sort((a, b) => a.id.localeCompare(b.id));
	if (own.length === 0) throw new Error(`Release "${slug}" has no tracks.`);

	return own.map(({ id, body, data }, index) => {
		const number = String(index + 1).padStart(2, "0");
		if (!id.startsWith(`${slug}/${number}-`)) {
			throw new Error(
				`Track "${id}": expected a file name starting with "${number}-". Numbers go from 01 without gaps or repeats.`,
			);
		}
		// The name is also in the address of the lyrics, where "?", "#" and "%" have a meaning of their own.
		if (!/^[\w.-]+$/.test(id.slice(slug.length + 1))) {
			throw new Error(
				`Track "${id}": the file name may have only a-z, A-Z, 0-9, ".", "_" and "-" in it.`,
			);
		}
		const lyrics = cleanLyrics(body ?? "");
		checkLyricsTimes(id, lyrics);
		return { id, ...data, lyrics };
	});
}

export function cleanLyrics(text: string): string {
	return text
		.replaceAll("\r\n", "\n")
		.replace(/^\s*\n/, "")
		.trimEnd();
}

/** A line that was added without its time would never be highlighted. */
function checkLyricsTimes(id: string, lyrics: string) {
	const lines = parseLyrics(lyrics).filter(({ text, start }) => text.trim() || start !== undefined);
	const mistyped = lines.find(({ text }) => /\[\d+:\d/.test(text));
	if (mistyped) {
		throw new Error(
			`Track "${id}": "${mistyped.text}" has a time that cannot be read. It looks like [01:02.5], first in the line or last after a space.`,
		);
	}
	if (lines.every(({ start }) => start === undefined)) return;

	let previous = 0;
	for (const { text, start, end } of lines) {
		if (start === undefined) {
			throw new Error(
				`Track "${id}": the line "${text}" has no time, such as [01:02.5], and others have.`,
			);
		}
		if (start < previous) {
			throw new Error(`Track "${id}": the line "${text}" has an earlier time than the one above.`);
		}
		if (end !== undefined && end < start) {
			throw new Error(`Track "${id}": the line "${text}" ends before it starts.`);
		}
		previous = end ?? start;
	}
}

function newestFirst<Entry extends { id: string; data: { date: string } }>(entries: Entry[]) {
	return entries.toSorted(
		(a, b) => b.data.date.localeCompare(a.data.date) || a.id.localeCompare(b.id),
	);
}

export function assembleNews<Entry extends NewsEntry>(news: Entry[]): Entry[] {
	for (const { id, body } of news) {
		if (!body?.trim()) throw new Error(`News "${id}" has no text below the second "---".`);
	}
	return newestFirst(news);
}

export function assembleAlbums<Entry extends AlbumEntry>(albums: Entry[]): Entry[] {
	for (const { id, data } of albums) {
		checkFolderName("Album", id);
		const names = new Set<string>();
		for (const { name } of data.photos) {
			if (!/^[\w-]+$/.test(name)) {
				throw new Error(
					`Album "${id}": the name of the photo "${name}" is its address, so use a-z, A-Z, 0-9, "_" and "-" only.`,
				);
			}
			if (names.has(name)) throw new Error(`Album "${id}" has two photos named "${name}".`);
			names.add(name);
		}
	}
	return newestFirst(albums);
}
