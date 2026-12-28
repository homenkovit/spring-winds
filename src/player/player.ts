import { allTracks, findRelease, releases } from "./catalog";
import { createQueue, type Queue, setShuffled, stepBack } from "./queue";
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
} from "./store";

// This element is never added to the page. The router replaces the document's contents on
// navigation, and this is what keeps the sound out of its reach.
const audio = new Audio();
audio.preload = "metadata";

const RESTART_THRESHOLD = 3;
const NEXT_REPEAT: Record<Repeat, Repeat> = { off: "all", all: "one", one: "off" };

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
			allTracks.map((track) => track.id),
			{ shuffled: true },
		),
	);
}

export function togglePlay() {
	if (!$queue.get()) {
		const latest = releases.at(0);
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
	audio.currentTime = seconds;
	syncTime();
}

export function setVolume(volume: number) {
	audio.volume = volume;
	$volume.set(volume);
}

export function toggleShuffle() {
	const shuffled = !$shuffle.get();
	$shuffle.set(shuffled);
	const queue = $queue.get();
	if (queue) $queue.set(setShuffled(queue, shuffled));
}

export function cycleRepeat() {
	$repeat.set(NEXT_REPEAT[$repeat.get()]);
}

function start(queue: Queue) {
	$queue.set(queue);
	const track = $track.get();
	if (!track) return;

	audio.src = track.src;
	$time.set({ current: 0, duration: track.duration });
	updateMetadata();
	play();
}

/** Goes on from where the sound stopped. */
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
	// Nothing was left to play.
	if (audio.paused) $status.set("paused");
});

// Lock screen, headphones and media keys.

function updateMetadata() {
	const track = $track.get();
	if (!track || !("mediaSession" in navigator)) return;
	const { cover } = track.release;
	navigator.mediaSession.metadata = new MediaMetadata({
		title: track.title,
		artist: "Spring Winds",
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

if ("mediaSession" in navigator) {
	const { mediaSession } = navigator;
	mediaSession.setActionHandler("play", resume);
	mediaSession.setActionHandler("pause", () => audio.pause());
	mediaSession.setActionHandler("previoustrack", previous);
	$nextQueue.subscribe((following) => {
		mediaSession.setActionHandler("nexttrack", following ? next : null);
	});
	mediaSession.setActionHandler("seekto", ({ seekTime }) => {
		if (seekTime !== undefined) seek(seekTime);
	});
}
