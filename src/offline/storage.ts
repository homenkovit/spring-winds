import type { CatalogRelease } from "../player/catalog";
import type { OfflineStorage } from "../player/offline";
import { playableSource } from "../player/source";
import { savePages } from "./pages";
import { registerWorker } from "./worker";

const MUSIC = "music";

/**
 * The same ending is in service-worker.js, which answers only for songs that have it. The music of
 * everyone else goes past it: a phone with a locked screen may stop a worker, and the song with it.
 */
const SAVED = "#saved";

/** An empty entry among the songs: the visitor has this release, even when its files are replaced. */
const markOf = ({ slug }: CatalogRelease) => new URL(`/saved-releases/${slug}`, location.href).href;

// Storage of a home screen app is its own, so what is saved before installing it stays in Safari.
const IPHONE_HINT =
	"Add this site to your Home Screen first (Share, then Add to Home Screen) and save the music there. What you save in Safari does not move there, and Safari may delete it if you do not visit for a week.";

const inSafariOnIPhone = (navigator as Navigator & { standalone?: boolean }).standalone === false;

export const offlineStorage: OfflineStorage = {
	hint: inSafariOnIPhone ? IPHONE_HINT : undefined,

	savedSource: (url) => url + SAVED,

	async savedReleases(releases) {
		const files = await savedFiles();
		const marked = releases.filter((release) => files.has(markOf(release)));
		const isComplete = (release: CatalogRelease) =>
			songsOf(release).every(({ url }) => files.has(url));
		return {
			complete: marked.filter(isComplete).map(({ slug }) => slug),
			outdated: marked.filter((release) => !isComplete(release)).map(({ slug }) => slug),
		};
	},

	async save(release, { signal, onProgress }) {
		// Without it the browser may delete everything when the device runs out of space. Nobody waits
		// for the answer, because Firefox asks the visitor.
		navigator.storage.persist?.().catch(() => {});

		const music = await caches.open(MUSIC);
		const songs = songsOf(release);
		const total = songs.reduce((sum, { duration }) => sum + duration, 0);
		let before = 0;
		try {
			for (const { url, duration } of songs) {
				const onPart = (part: number) => onProgress((before + part * duration) / total);
				if (!(await music.match(url))) await saveSong(music, url, { signal, onPart });
				before += duration;
				onPart(0);
			}
			await registerWorker();
			signal.throwIfAborted();
			await music.put(markOf(release), new Response());
		} catch (error) {
			// Or the next visit would go on with an outdated release that the visitor has stopped.
			if (signal.aborted) await music.delete(markOf(release));
			throw error;
		}
		// They are there already, unless the visitor saves data or the connection was lost.
		savePages().catch(() => {});
	},

	async remove(release) {
		const music = await caches.open(MUSIC);
		await music.delete(markOf(release));
		await Promise.all(songsOf(release).map(({ url }) => music.delete(url)));
	},
};

export const hasMusic = async () => (await savedFiles()).size > 0;

/** Songs that have been replaced, and releases that are gone from the site. */
export async function removeOutdated(releases: CatalogRelease[]) {
	const current = new Set(
		releases.flatMap((release) => [markOf(release), ...songsOf(release).map(({ url }) => url)]),
	);
	const outdated = [...(await savedFiles())].filter((url) => !current.has(url));
	if (outdated.length === 0) return;
	const music = await caches.open(MUSIC);
	await Promise.all(outdated.map((url) => music.delete(url)));
}

/** Does not create the cache for those who save nothing. */
async function savedFiles(): Promise<Set<string>> {
	if (!(await caches.has(MUSIC))) return new Set();
	return new Set((await (await caches.open(MUSIC)).keys()).map(({ url }) => url));
}

const songsOf = ({ tracks }: CatalogRelease) =>
	tracks.map((track) => ({
		url: new URL(playableSource(track), location.href).href,
		duration: track.duration,
	}));

async function saveSong(
	music: Cache,
	url: string,
	{ signal, onPart }: { signal: AbortSignal; onPart(part: number): void },
) {
	// Past the browser's cache: what a player has put there came without CORS and cannot be read.
	const response = await fetch(url, { signal, cache: "reload" });
	if (!response.ok || !response.body) throw new Error(`${url}: ${response.status}`);
	const size = Number(response.headers.get("Content-Length"));
	let loaded = 0;
	const counter = new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({
		transform(chunk, stream) {
			loaded += chunk.byteLength;
			if (size) onPart(Math.min(loaded / size, 1));
			stream.enqueue(chunk);
		},
	});
	await music.put(
		url,
		new Response(response.body.pipeThrough(counter), {
			headers: { "Content-Type": response.headers.get("Content-Type") ?? "" },
		}),
	);
}
