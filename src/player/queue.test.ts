import assert from "node:assert/strict";
import { test } from "node:test";
import { advance, createQueue, setShuffled, stepBack } from "./queue.ts";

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

test("shuffle keeps every track once and the chosen one first", () => {
	const queue = createQueue(ids, { startId: "c", shuffled: true });
	assert.equal(queue.order[0], "c");
	assert.deepEqual([...queue.order].sort(), ids);
});

test("switching shuffle on and off keeps the current track and restores the order", () => {
	const shuffled = setShuffled(createQueue(ids, { startId: "b", release: "r" }), true);
	assert.equal(shuffled.order[shuffled.index], "b");
	const restored = setShuffled(shuffled, false);
	assert.deepEqual(restored.order, ids);
	assert.equal(restored.index, 1);
	assert.equal(restored.release, "r");
});
