import {
	$releases,
	type CatalogRelease,
	findRelease,
	findTrack,
	setCatalog,
	type Track,
} from "./catalog.ts";
import { createQueue, keepTracks, type Queue, setShuffled, stepBack } from "./queue.ts";
import { readSaved, save } from "./saved.ts";
import {
	$active,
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
// The page comes first. Then the chosen track loads ahead, so that music starts without a wait.
audio.preload = "none";
if (document.readyState === "complete") loadAhead();
else window.addEventListener("load", loadAhead, { once: true });

function loadAhead() {
	// Only Chromium tells about it, and TypeScript does not know it.
	const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
	if (!connection?.saveData) audio.preload = "auto";
}

const source = ({ sources }: Track) =>
	(sources.find(({ type }) => audio.canPlayType(type) !== "") ?? sources[sources.length - 1]).src;

const RESTART_THRESHOLD = 3;
let hasNewerStateToSave = false;
/** The latest release is in the player only because the visitor has not chosen anything yet. */
let nothingChosen = false;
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
	if (!$queue.get()) return;
	if (audio.paused || audio.error) {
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
	nothingChosen = false;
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

	audio.src = source(track);
	// Also when it is 0: a restored position that was never played would pass on to this track.
	audio.currentTime = position;
	$time.set({ current: position, duration: track.duration });
	updateMetadata();
	return true;
}

function resume() {
	const track = $track.get();
	// Safari on iPhone loads only the metadata ahead, and a jump made before the sound is there never
	// ends. The saved position is such a jump.
	const stuck = audio.seeking && audio.readyState === HTMLMediaElement.HAVE_METADATA;
	// A failed element never asks for its file again by itself either.
	if (track && (audio.error || stuck)) {
		const position = audio.currentTime;
		audio.src = source(track);
		audio.currentTime = position;
	}
	play();
}

function play() {
	nothingChosen = false;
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
audio.addEventListener("error", () => {
	// When loading ahead fails, nobody has asked for music yet. Play tries again.
	if ($active.get()) $status.set("error");
});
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
	if (saved) {
		$shuffle.set(saved.shuffle);
		$repeat.set(saved.repeat);
	}
	const queue = saved?.queue && keepTracks(saved.queue, (id) => findTrack(id) !== undefined);
	if (queue ? load(queue, saved.position) : loadLatestRelease()) $status.set("paused");
}

function loadLatestRelease(): boolean {
	const latest = $releases.get().at(0);
	if (!latest) return false;
	nothingChosen = true;
	const startId = latest.tracks[0].id;
	return load(releaseQueue(latest, { startId, shuffled: $shuffle.get() }), 0);
}

function remember() {
	const queue = $queue.get();
	if (!queue || !hasNewerStateToSave) return;
	// Another tab may have saved a choice.
	const chosen = nothingChosen ? readSaved() : { queue, position: audio.currentTime };
	save({
		queue: chosen?.queue,
		position: chosen?.position ?? 0,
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
