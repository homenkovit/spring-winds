import { atom, computed } from "nanostores";
import { $releases, type CatalogRelease, findTrack, olderRelease } from "./catalog.ts";
import { $unavailable } from "./offline.ts";
import { advance, createQueue, type Queue, stepUntil } from "./queue.ts";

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

export const isTrackAvailable = (id: string) =>
	!$unavailable.get().has(findTrack(id)?.release.slug ?? "");

export const $nextQueue = computed(
	[$queue, $repeat, $shuffle, $releases, $unavailable],
	(queue, repeat, shuffled, _releases, unavailable) => {
		if (!queue) return null;
		const following = stepUntil(queue, (from) => advance(from, repeat !== "off"), isTrackAvailable);
		if (following) return following;
		let release = queue.release === undefined ? undefined : olderRelease(queue.release);
		while (release && unavailable.has(release.slug)) release = olderRelease(release.slug);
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
