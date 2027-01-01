import type { FileList } from "./list-files";

const PAGES = "pages-";
/** The same header is in service-worker.js. */
const PAST_THE_COPY = { "X-Past-The-Copy": "1" };

const LIST = "/offline-files.json";

let saving: Promise<void> | undefined;

/** Saves all pages, or renews them after an update of the site. Goes on from where it stopped. */
export function savePages(): Promise<void> {
	saving ??= save().finally(() => {
		saving = undefined;
	});
	return saving;
}

async function save() {
	// The development server has no list of files.
	if (import.meta.env.DEV) return;
	const response = await fetch(fresh(LIST));
	if (!response.ok) throw new Error(`${LIST}: ${response.status}`);
	const list = response.clone();
	const { version, files }: FileList = await response.json();
	const name = PAGES + version;
	const pages = await caches.open(name);
	if (await pages.match(LIST)) return;

	// One by one, to leave the connection to the page and the music.
	for (const file of files) {
		if (await pages.match(file, { ignoreVary: true })) continue;
		// Names in _astro change with the contents, so the older copy has the same file.
		const kept = file.startsWith("/_astro/") && (await caches.match(file, { ignoreVary: true }));
		if (kept) await pages.put(file, kept);
		else await pages.add(fresh(file));
	}
	// The last one: it marks the copy as complete.
	await pages.put(LIST, list);
	await removeOtherCopies(name);
}

async function removeOtherCopies(current: string) {
	const names = (await caches.keys()).filter((name) => name.startsWith(PAGES) && name !== current);
	await Promise.all(names.map((name) => caches.delete(name)));
}

const fresh = (file: string) =>
	new Request(file, { cache: "no-cache", headers: PAST_THE_COPY, priority: "low" });
