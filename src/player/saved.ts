import type { Queue } from "./queue.ts";
import type { Repeat } from "./store.ts";

// All tabs share it: the last one that played wins.
const KEY = "player";
// Apart from the rest: a tab that only changes the volume must not replace the place saved by another.
const VOLUME_KEY = "player-volume";

export interface Saved {
	/** Absent until the visitor chooses some music. */
	queue?: Queue;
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

export function saveVolume(volume: number) {
	try {
		localStorage.setItem(VOLUME_KEY, String(volume));
	} catch {
		// Storage is full or forbidden. The volume lasts until a reload.
	}
}

export function readSavedVolume(): number | undefined {
	try {
		const volume = Number.parseFloat(localStorage.getItem(VOLUME_KEY) ?? "");
		if (volume >= 0 && volume <= 1) return volume;
	} catch {
		// Storage is forbidden.
	}
}

/** An older version of the site may have written something else. */
function isSaved(value: unknown): value is Saved {
	const saved = value as Partial<Saved> | null;
	if (!saved) return false;
	const { queue } = saved;
	const isQueue =
		Array.isArray(queue?.source) && Array.isArray(queue.order) && Number.isInteger(queue.index);
	return (
		(queue === undefined || isQueue) &&
		Number.isFinite(saved.position) &&
		typeof saved.shuffle === "boolean" &&
		["off", "all", "one"].includes(saved.repeat ?? "")
	);
}
