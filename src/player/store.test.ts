import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { type CatalogRelease, setCatalog } from "./catalog.ts";
import { $offlineCopies, $online } from "./offline.ts";
import { $nextQueue, $queue, $repeat, $shuffle, $track, releaseQueue } from "./store.ts";

const release = (slug: string, songs = 1): CatalogRelease => ({
	slug,
	title: slug,
	artist: "",
	kind: "",
	year: "",
	url: "",
	links: [],
	cover: { src: "", size: 1 },
	tracks: Array.from({ length: songs }, (_, index) => ({
		id: `${slug}/${index + 1}`,
		title: "",
		sources: [],
		downloads: { mp3: "", flac: "", wav: "" },
		duration: 1,
	})),
});

const newer = release("newer", 2);
const older = release("older");

const play = (played: CatalogRelease, startId?: string) =>
	$queue.set(releaseQueue(played, { startId, shuffled: false }));
const nextId = () => {
	const queue = $nextQueue.get();
	return queue?.order[queue.index];
};

beforeEach(() => {
	setCatalog([newer, older]);
	$queue.set(null);
	$repeat.set("off");
	$shuffle.set(false);
	$online.set(true);
	$offlineCopies.set(null);
});

test("the next song comes from the release, then from the older one", () => {
	play(newer);
	assert.equal(nextId(), "newer/2");
	play(newer, "newer/2");
	assert.equal(nextId(), "older/1");
	play(older);
	assert.equal(nextId(), undefined);
});

test("on repeat a release starts again instead of leading to the older one", () => {
	$repeat.set("all");
	play(newer, "newer/2");
	assert.equal(nextId(), "newer/1");
});

test("a new catalogue changes what comes next, also for those who already listen", () => {
	const seen: (string | undefined)[] = [];
	const stop = $nextQueue.listen(() => seen.push(nextId()));
	play(older);
	setCatalog([newer, older, release("oldest")]);
	stop();
	assert.equal(seen.at(-1), "oldest/1");
});

test("a song that is gone from the catalogue stays known while it is in the queue", () => {
	play(older);
	setCatalog([newer]);
	assert.equal($track.get()?.id, "older/1");
	assert.equal(nextId(), undefined);
});

test("without a network releases that are not saved are stepped over", () => {
	const oldest = release("oldest");
	setCatalog([newer, older, oldest]);
	$offlineCopies.set({ newer: { state: "saved" }, oldest: { state: "saved" } });
	play(newer, "newer/2");
	assert.equal(nextId(), "older/1");
	$online.set(false);
	assert.equal(nextId(), "oldest/1");
});
