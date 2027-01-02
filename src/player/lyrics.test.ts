import assert from "node:assert/strict";
import { test } from "node:test";
import { parseLyrics, plainLyrics, rowAt, withPauses } from "./lyrics.ts";

const SOURCE = "[00:04.3] One\n[00:10] Two\n\n[01:02.55]   Three";

test("lines have their text and time", () => {
	assert.deepEqual(parseLyrics(SOURCE), [
		{ text: "One", start: 4.3 },
		{ text: "Two", start: 10 },
		{ text: "" },
		{ text: "  Three", start: 62.55 },
	]);
	assert.equal(plainLyrics(SOURCE), "One\nTwo\n\n  Three");
});

test("brackets that are not a time belong to the text", () => {
	const text = "[Chorus]\n[00:75] La\nLa [00:10]";
	assert.equal(plainLyrics(text), text);
});

test("a line may have the time when the voice stops", () => {
	const source = "[00:04] One [00:08.5]\n[00:10] Two [x]";
	assert.deepEqual(parseLyrics(source), [
		{ text: "One", start: 4, end: 8.5 },
		{ text: "Two [x]", start: 10 },
	]);
	assert.equal(plainLyrics(source), "One\nTwo [x]");
});

test("long pauses get a row of their own, in place of an empty line", () => {
	const rows = (source: string) => withPauses(parseLyrics(source));
	assert.deepEqual(rows("[00:09] One [00:12]\n\n[00:20] Two [00:22]\n[00:30] Three [00:33]"), [
		{ text: "", start: 0, pauseEnd: 9, inserted: true },
		{ text: "One", start: 9, end: 12 },
		{ text: "", start: 12, pauseEnd: 20 },
		{ text: "Two", start: 20, end: 22 },
		{ text: "", start: 22, pauseEnd: 30, inserted: true },
		{ text: "Three", start: 30, end: 33 },
		{ text: "", start: 33, pauseEnd: undefined, inserted: true },
	]);
	const short = "[00:02] One [00:04]\n\n[00:08] Two";
	assert.deepEqual(rows(short), parseLyrics(short));
});

test("the current line is the last one that has started", () => {
	const lines = parseLyrics(SOURCE);
	assert.equal(rowAt(lines, 0), -1);
	assert.equal(rowAt(lines, 4.3), 0);
	assert.equal(rowAt(lines, 9), 0);
	assert.equal(rowAt(lines, 40), 1);
	assert.equal(rowAt(lines, 100), 3);
	assert.equal(rowAt(parseLyrics("One\nTwo"), 100), -1);
});
