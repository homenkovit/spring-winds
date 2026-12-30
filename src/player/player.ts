import { $releases, type CatalogRelease, findRelease, findTrack, setCatalog } from "./catalog.ts";
import { createQueue, keepTracks, type Queue, setShuffled, stepBack } from "./queue.ts";
import { readSaved, save } from "./saved.ts";
import {
	$nextQueue,
	$queue,
	$repeat,
	$shuffle,
	$status,
	$time,
	$track,
	$volume,
	type Repeat,
	releaseQueue,
} from "./store.ts";

// This element is never added to the page. The router replaces the document's contents on
// navigation, and this is what keeps the sound out of its reach.
const audio = new Audio();
// Files are asked for only when they play: a restored track must not cost a request on every visit.
audio.preload = "none";

const RESTART_THRESHOLD = 3;
let hasNewerStateToSave = false;
const NEXT_REPEAT: Record<Repeat, Repeat> = { off: "all", all: "one", one: "off" };

let restored = false;

export function setReleases(newestFirst: CatalogRelease[]) {
	setCatalog(newestFirst);
	if (!restored) restore();
	restored = true;
}

export function playRelease(slug: string, trackId?: string) {
	const release = findRelease(slug);
	if (release) start(releaseQueue(release, { startId: trackId, shuffled: $shuffle.get() }));
}

export function shuffleRelease(slug: string) {
	$shuffle.set(true);
	playRelease(slug);
}

export function shuffleAll() {
	$shuffle.set(true);
	start(
		createQueue(
			$releases.get().flatMap((release) => release.tracks.map((track) => track.id)),
			{ shuffled: true },
		),
	);
}

export function togglePlay() {
	if (!$queue.get()) {
		const latest = $releases.get().at(0);
		if (latest) playRelease(latest.slug);
	} else if (audio.paused || audio.error) {
		resume();
	} else {
		audio.pause();
	}
}

export function next() {
	const following = $nextQueue.get();
	if (following) {
		start(following);
	} else {
		audio.pause();
		seek(0);
	}
}

export function previous() {
	const queue = $queue.get();
	if (!queue) return;

	const before = audio.currentTime > RESTART_THRESHOLD ? null : stepBack(queue);
	if (before) start(before);
	else seek(0);
}

export function seek(seconds: number) {
	hasNewerStateToSave = true;
	audio.currentTime = seconds;
	syncTime();
}

export function setVolume(volume: number) {
	audio.volume = volume;
	$volume.set(volume);
}

export function toggleShuffle() {
	hasNewerStateToSave = true;
	const shuffled = !$shuffle.get();
	$shuffle.set(shuffled);
	const queue = $queue.get();
	if (queue) $queue.set(setShuffled(queue, shuffled));
}

export function cycleRepeat() {
	hasNewerStateToSave = true;
	$repeat.set(NEXT_REPEAT[$repeat.get()]);
}

function start(queue: Queue) {
	if (load(queue, 0)) play();
}

function load(queue: Queue, position: number): boolean {
	$queue.set(queue);
	const track = $track.get();
	if (!track) return false;

	audio.src = track.src;
	// Also when it is 0: a restored position that was never played would pass on to this track.
	audio.currentTime = position;
	$time.set({ current: position, duration: track.duration });
	updateMetadata();
	return true;
}

function resume() {
	const track = $track.get();
	if (audio.error && track) {
		// A failed element never asks for its file again by itself, so load it anew.
		const position = audio.currentTime;
		audio.src = track.src;
		audio.currentTime = position;
	}
	play();
}

function play() {
	hasNewerStateToSave = true;
	$status.set("loading");
	audio.play().catch((error: DOMException) => {
		// A newer track or a pause replaced this request.
		if (error.name === "AbortError") return;
		$status.set(error.name === "NotAllowedError" ? "paused" : "error");
	});
}

function syncTime() {
	const duration = Number.isFinite(audio.duration) ? audio.duration : ($track.get()?.duration ?? 0);
	$time.set({ current: audio.currentTime, duration });
}

audio.addEventListener("timeupdate", syncTime);
audio.addEventListener("durationchange", () => {
	syncTime();
	updatePosition();
});
audio.addEventListener("seeked", updatePosition);
audio.addEventListener("playing", () => {
	$status.set("playing");
	updatePosition();
});
audio.addEventListener("waiting", () => {
	if (!audio.paused) $status.set("loading");
});
audio.addEventListener("pause", () => {
	if (audio.paused && !audio.ended) $status.set("paused");
});
audio.addEventListener("error", () => $status.set("error"));
audio.addEventListener("ended", () => {
	if ($repeat.get() === "one") {
		seek(0);
		play();
		return;
	}
	next();
	if (!audio.paused) return;
	// Nothing was left to play. The pause before this event saved the end of the track.
	$status.set("paused");
	remember();
});

function restore() {
	const saved = readSaved();
	const queue = saved && keepTracks(saved.queue, (id) => findTrack(id) !== undefined);
	if (!saved || !queue) return;

	$shuffle.set(saved.shuffle);
	$repeat.set(saved.repeat);
	if (load(queue, saved.position)) $status.set("paused");
}

function remember() {
	const queue = $queue.get();
	if (!queue || !hasNewerStateToSave) return;
	save({
		queue,
		position: audio.currentTime,
		shuffle: $shuffle.get(),
		repeat: $repeat.get(),
	});
	// A paused tab has nothing newer from here on, and another one may play in the meantime.
	if (audio.paused) hasNewerStateToSave = false;
}

// Phones may close a hidden page without a word, so the last chance is when it gets hidden. With
// the screen locked the music goes on, so new tracks and pauses count too.
window.addEventListener("pagehide", remember);
document.addEventListener("visibilitychange", () => {
	if (document.hidden) remember();
});
audio.addEventListener("playing", remember);
audio.addEventListener("pause", remember);

function updateMetadata() {
	const track = $track.get();
	if (!track || !("mediaSession" in navigator)) return;
	const { cover } = track.release;
	navigator.mediaSession.metadata = new MediaMetadata({
		title: track.title,
		artist: track.release.artist,
		album: track.release.title,
		artwork: [{ src: cover.src, sizes: `${cover.size}x${cover.size}`, type: "image/jpeg" }],
	});
}

function updatePosition() {
	if (!("mediaSession" in navigator) || !Number.isFinite(audio.duration)) return;
	navigator.mediaSession.setPositionState({
		duration: audio.duration,
		position: Math.min(audio.currentTime, audio.duration),
	});
}

function updateNextAction() {
	navigator.mediaSession.setActionHandler("nexttrack", $nextQueue.get() ? next : null);
}

if ("mediaSession" in navigator) {
	const { mediaSession } = navigator;
	$nextQueue.listen(updateNextAction);
	// Safari on iPhone drops the actions that are set before any sound, and the lock screen then
	// shows their buttons as disabled. So they are set each time the music starts.
	audio.addEventListener("playing", () => {
		mediaSession.setActionHandler("play", resume);
		mediaSession.setActionHandler("pause", () => audio.pause());
		mediaSession.setActionHandler("previoustrack", previous);
		mediaSession.setActionHandler("seekto", ({ seekTime }) => {
			if (seekTime !== undefined) seek(seekTime);
		});
		updateNextAction();
	});
}
