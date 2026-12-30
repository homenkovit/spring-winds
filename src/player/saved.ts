import type { Queue } from "./queue.ts";
import type { Repeat } from "./store.ts";

// All tabs share it: the last one that played wins.
const KEY = "player";

export interface Saved {
	queue: Queue;
	position: number;
	shuffle: boolean;
	repeat: Repeat;
}

export function save(state: Saved) {
	try {
		localStorage.setItem(KEY, JSON.stringify(state));
	} catch {
		// Storage is full or forbidden. The music plays without it.
	}
}

export function readSaved(): Saved | null {
	try {
		const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
		return isSaved(value) ? value : null;
	} catch {
		return null;
	}
}

/** An older version of the site may have written something else. */
function isSaved(value: unknown): value is Saved {
	const saved = value as Partial<Saved> | null;
	return (
		Array.isArray(saved?.queue?.source) &&
		Array.isArray(saved.queue.order) &&
		Number.isInteger(saved.queue.index) &&
		Number.isFinite(saved.position) &&
		typeof saved.shuffle === "boolean" &&
		["off", "all", "one"].includes(saved.repeat ?? "")
	);
}
