import assert from "node:assert/strict";
import { test } from "node:test";
import { downloadName, formatTime, summarizeTracks } from "./format.ts";

test("times have two digits for seconds and never go below zero", () => {
	assert.equal(formatTime(265.9), "4:25");
	assert.equal(formatTime(5), "0:05");
	assert.equal(formatTime(-1), "0:00");
});

test("a release is summed up in words", () => {
	assert.equal(summarizeTracks([{ duration: 265 }]), "1 song, 4 min 25 sec");
	assert.equal(summarizeTracks([{ duration: 20.4 }, { duration: 20.4 }]), "2 songs, 41 sec");
	assert.equal(summarizeTracks([{ duration: 120 }]), "1 song, 2 min");
});

test("a download has a name that any system can save", () => {
	const artist = "Spring Winds";
	assert.equal(
		downloadName({ artist, title: "Who? / Me" }, "flac"),
		"Spring Winds - Who_ _ Me.flac",
	);
	assert.equal(
		downloadName({ artist, title: "Sway", zip: true }, "mp3"),
		"Spring Winds - Sway (MP3).zip",
	);
});
