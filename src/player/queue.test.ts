import assert from "node:assert/strict";
import { test } from "node:test";
import { advance, createQueue, keepTracks, setShuffled, stepBack, stepUntil } from "./queue.ts";

const ids = ["a", "b", "c", "d"];

test("starts from the chosen track in natural order", () => {
	const queue = createQueue(ids, { startId: "c" });
	assert.deepEqual(queue.order, ids);
	assert.equal(queue.index, 2);
});

test("ends after the last track, or wraps when repeating", () => {
	const last = createQueue(ids, { startId: "d" });
	assert.equal(advance(last, false), null);
	assert.equal(advance(last, true)?.index, 0);
});

test("does not step back before the first track", () => {
	assert.equal(stepBack(createQueue(ids)), null);
	assert.equal(stepBack(createQueue(ids, { startId: "b" }))?.index, 0);
});

test("shuffle mixes the tracks, keeps each once and the chosen one first", () => {
	const queue = createQueue(ids, { startId: "c", shuffled: true, random: () => 0 });
	assert.deepEqual(queue.order, ["c", "b", "d", "a"]);
});

test("switching shuffle on and off keeps the current track and restores the order", () => {
	const shuffled = setShuffled(createQueue(ids, { startId: "b", release: "r" }), true);
	assert.equal(shuffled.order[shuffled.index], "b");
	const restored = setShuffled(shuffled, false);
	assert.deepEqual(restored.order, ids);
	assert.equal(restored.index, 1);
	assert.equal(restored.release, "r");
});

test("tracks that are gone leave the queue, and the current one stays current", () => {
	const queue = createQueue(ids, { startId: "c", release: "x" });
	const kept = keepTracks(queue, (id) => id !== "a");
	assert.deepEqual(kept, {
		source: ["b", "c", "d"],
		order: ["b", "c", "d"],
		index: 1,
		release: "x",
	});
	assert.equal(
		keepTracks(queue, (id) => id !== "c"),
		null,
	);
});

test("songs that cannot play are stepped over, and it ends when none can", () => {
	const queue = createQueue(ids, { startId: "b" });
	const wrap = (from: typeof queue) => advance(from, true);
	assert.equal(stepUntil(queue, wrap, (id) => id === "d")?.index, 3);
	assert.equal(
		stepUntil(queue, stepBack, (id) => id === "d"),
		null,
	);
	assert.equal(
		stepUntil(queue, wrap, () => false),
		null,
	);
});
