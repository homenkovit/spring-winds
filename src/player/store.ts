import { atom, computed } from "nanostores";
import { type CatalogRelease, findTrack, olderRelease } from "./catalog";
import { advance, createQueue, type Queue } from "./queue";

export type Status = "idle" | "loading" | "playing" | "paused" | "error";
export type Repeat = "off" | "all" | "one";

// The interface only reads these stores. Changes go through the commands in player.ts.
export const $queue = atom<Queue | null>(null);
export const $status = atom<Status>("idle");
export const $time = atom({ current: 0, duration: 0 });
export const $volume = atom(1);
export const $shuffle = atom(false);
export const $repeat = atom<Repeat>("off");

export const $track = computed($queue, (queue) => findTrack(queue?.order[queue.index]));

/** What plays after the current track, or null when the music is about to end. */
export const $nextQueue = computed([$queue, $repeat, $shuffle], (queue, repeat, shuffled) => {
	if (!queue) return null;
	const following = advance(queue, repeat !== "off");
	if (following) return following;
	const release = queue.release === undefined ? undefined : olderRelease(queue.release);
	return release ? releaseQueue(release, { shuffled }) : null;
});

export function releaseQueue(
	release: CatalogRelease,
	options: { startId?: string; shuffled: boolean },
): Queue {
	return createQueue(
		release.tracks.map((track) => track.id),
		{ ...options, release: release.slug },
	);
}
