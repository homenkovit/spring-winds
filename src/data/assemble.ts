// Puts releases together from their files and checks what a schema cannot see: how files relate to
// each other. Pure functions, so they can be tested on their own.

export interface TrackEntry {
	/** Release folder and file name: "sway/01-taste-of-dust". */
	id: string;
	body?: string;
	data: { title: string; audio: string; duration: number };
}

export interface ReleaseEntry<Cover> {
	/** Folder name. */
	id: string;
	data: { title: string; kind: "Single" | "EP" | "Album"; date: string; cover: Cover };
}

export interface CoverImage {
	src: string;
	width: number;
	height: number;
	format: string;
}

/** What each folder of src/content may hold. The collections skip anything else without a word. */
const CONTENT_FILES: Record<string, { allowed: RegExp; holds: string }> = {
	releases: {
		allowed: /^[^/]+\/[^/]+\.(md|ya?ml|jpe?g)$/,
		holds: "a folder per release with release.yaml, a .jpg cover and .md tracks",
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

/** Fails on files that would silently stay off the site. Paths are relative to src/content. */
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

/** Newest first, tracks in the order of the numbers in their file names. */
export function assembleReleases<
	Cover extends CoverImage,
	Release extends ReleaseEntry<Cover>,
	Track extends TrackEntry,
>(releases: Release[], tracks: Track[]) {
	for (const { id } of tracks) {
		const folder = id.split("/")[0];
		if (!releases.some((release) => release.id === folder)) {
			throw new Error(`Track "${id}": there is no release.yaml in its folder.`);
		}
	}

	return releases
		.map(({ id, data }) => {
			if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) {
				throw new Error(
					`Release "${id}": the folder name is the address, so use a-z, 0-9 and "-" only.`,
				);
			}
			const { width, height, format } = data.cover;
			if (width !== height || format !== "jpg") {
				throw new Error(
					`Release "${id}": the cover must be a square JPEG, not ${width}×${height} ${format}.`,
				);
			}
			return { slug: id, ...data, tracks: releaseTracks(id, tracks) };
		})
		.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
}

function releaseTracks<Track extends TrackEntry>(slug: string, tracks: Track[]) {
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
		return { id, ...data, lyrics: parseLyrics(body ?? "") };
	});
}

/** Verses, each a list of lines. Empty when there are no lyrics. */
export function parseLyrics(text: string): string[][] {
	return text
		.split(/\r?\n\s*\n/)
		.map((verse) =>
			verse
				.split("\n")
				.map((line) => line.trim())
				.filter(Boolean),
		)
		.filter((verse) => verse.length > 0);
}
