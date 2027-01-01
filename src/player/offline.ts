import { atom, computed } from "nanostores";
import { $releases, type CatalogRelease, findRelease, type Track } from "./catalog.ts";
import { playableSource } from "./source.ts";

/** How the site keeps music on the device. The player only asks for it and shows the result. */
export interface OfflineStorage {
	savedReleases(releases: CatalogRelease[]): Promise<SavedReleases>;
	/** Rejects when it fails or is stopped. The next call may go on from there. */
	save(release: CatalogRelease, options: SaveOptions): Promise<void>;
	remove(release: CatalogRelease): Promise<void>;
	/** The address that plays the copy of a song. */
	savedSource(url: string): string;
	/** What the visitor should know before the first release is saved. */
	hint?: string;
}

/** Slugs. */
interface SavedReleases {
	complete: string[];
	/** They were saved, but their files have been replaced since then. */
	outdated: string[];
}

interface SaveOptions {
	signal: AbortSignal;
	/** From 0 to 1. */
	onProgress(progress: number): void;
}

type OfflineCopy = { state: "none" | "saved" | "failed" } | { state: "saving"; progress: number };

const NONE: OfflineCopy = { state: "none" };

/** By the slugs of releases. `null` until it is known what is saved, or when nothing can be. */
export const $offlineCopies = atom<Record<string, OfflineCopy> | null>(null);

export const $online = atom(true);

/** One for all, so that with a network nobody is told about a change that is none. */
const NOTHING: ReadonlySet<string> = new Set();

/** The slugs of the releases that cannot play now, because there is no network. */
export const $unavailable = computed(
	[$online, $offlineCopies, $releases],
	(online, copies, releases) =>
		online || !copies
			? NOTHING
			: new Set(releases.map(({ slug }) => slug).filter((slug) => copies[slug]?.state !== "saved")),
);

export const $availableReleases = computed([$releases, $unavailable], (releases, unavailable) =>
	releases.filter(({ slug }) => !unavailable.has(slug)),
);

export const offlineCopy = (slug: string) => $offlineCopies.get()?.[slug] ?? NONE;

export function sourceOf(track: Track): string {
	const url = new URL(playableSource(track), location.href).href;
	const saved = offlineCopy(track.release.slug).state === "saved";
	return storage && saved ? storage.savedSource(url) : url;
}

let storage: OfflineStorage | undefined;
let outdated: string[] = [];
const saving = new Map<string, AbortController>();

/** Those who have saved something already know it. */
export function hintBeforeSaving() {
	const copies = Object.values($offlineCopies.get() ?? {});
	return copies.every(({ state }) => state === "none") ? storage?.hint : undefined;
}

export async function setOfflineStorage(offlineStorage: OfflineStorage) {
	const saved = await offlineStorage.savedReleases($releases.get()).catch(() => undefined);
	// The browser forbids to keep anything.
	if (!saved) return;
	storage = offlineStorage;
	outdated = saved.outdated;
	$offlineCopies.set(Object.fromEntries(saved.complete.map((slug) => [slug, { state: "saved" }])));

	const readNetwork = () => $online.set(navigator.onLine);
	readNetwork();
	window.addEventListener("online", readNetwork);
	window.addEventListener("offline", readNetwork);
}

/** Saves again the releases whose files have been replaced. Returns false when that failed. */
export async function renewOutdated(): Promise<boolean> {
	for (const slug of outdated) {
		if (offlineCopy(slug).state === "none") await toggleOffline(slug);
	}
	return outdated.every((slug) => offlineCopy(slug).state !== "failed");
}

/** Saves a release, stops saving it, or removes it. */
export async function toggleOffline(slug: string) {
	const release = findRelease(slug);
	if (!release || !storage) return;
	const stop = saving.get(slug);
	if (stop) stop.abort();
	else if (offlineCopy(slug).state === "saved") await remove(release, storage);
	else await save(release, storage);
}

async function save(release: CatalogRelease, { save }: OfflineStorage) {
	const { slug } = release;
	const controller = new AbortController();
	const { signal } = controller;
	let shown = -1;
	const onProgress = (exact: number) => {
		// A song comes in hundreds of pieces, and each change redraws every button.
		const progress = Math.round(exact * 100) / 100;
		if (signal.aborted || progress === shown) return;
		shown = progress;
		setCopy(slug, { state: "saving", progress });
	};
	saving.set(slug, controller);
	onProgress(0);
	try {
		await save(release, { signal, onProgress });
		setCopy(slug, { state: "saved" });
	} catch {
		setCopy(slug, { state: signal.aborted ? "none" : "failed" });
	} finally {
		saving.delete(slug);
	}
}

async function remove(release: CatalogRelease, { remove }: OfflineStorage) {
	await remove(release);
	setCopy(release.slug, NONE);
}

const setCopy = (slug: string, copy: OfflineCopy) =>
	$offlineCopies.set({ ...$offlineCopies.get(), [slug]: copy });
