import { atom, computed } from "nanostores";
import { $releases, type CatalogRelease, findTrack, olderRelease } from "./catalog.ts";
import { advance, createQueue, type Queue } from "./queue.ts";

export type Status = "idle" | "loading" | "playing" | "paused" | "error";
export type Repeat = "off" | "all" | "one";

export const $queue = atom<Queue | null>(null);
export const $status = atom<Status>("idle");
/** The visitor wants to hear music, even if it is still loading. */
export const $active = computed($status, (status) => status === "playing" || status === "loading");
export const $time = atom({ current: 0, duration: 0 });
export const $volume = atom(1);
export const $shuffle = atom(false);
export const $repeat = atom<Repeat>("off");

export const $track = computed($queue, (queue) => findTrack(queue?.order[queue.index]));

export const $nextQueue = computed(
	[$queue, $repeat, $shuffle, $releases],
	(queue, repeat, shuffled) => {
		if (!queue) return null;
		const following = advance(queue, repeat !== "off");
		if (following) return following;
		const release = queue.release === undefined ? undefined : olderRelease(queue.release);
		return release ? releaseQueue(release, { shuffled }) : null;
	},
);

export function releaseQueue(
	release: CatalogRelease,
	options: { startId?: string; shuffled: boolean },
): Queue {
	return createQueue(
		release.tracks.map((track) => track.id),
		{ ...options, release: release.slug },
	);
}
