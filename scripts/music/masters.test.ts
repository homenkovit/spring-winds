import assert from "node:assert/strict";
import { test } from "node:test";
import { matchMasters } from "./masters.ts";

const tracks = ["01-low-tide", "02-salt-wind"];

test("a WAV belongs to the track with the same number", () => {
	assert.deepEqual(matchMasters(tracks, ["2. Salt Wind.WAV", "cover.jpg", "01 Low Tide.wav"]), [
		"01 Low Tide.wav",
		"2. Salt Wind.WAV",
	]);
	assert.deepEqual(matchMasters(["01-lone-star"], ["Lone Star master.wav"]), [
		"Lone Star master.wav",
	]);
});

test("a missing, doubled or extra WAV is an error", () => {
	const cases: [RegExp, string[]][] = [
		[/"02-salt-wind".*none/, ["01.wav"]],
		[/"01-low-tide".*01 new\.wav, 01\.wav/, ["01 new.wav", "01.wav", "02.wav"]],
		[/number of 03\.wav/, ["01.wav", "02.wav", "03.wav"]],
		[/number of demo\.wav/, ["01.wav", "02.wav", "demo.wav"]],
	];
	for (const [message, files] of cases) {
		assert.throws(() => matchMasters(tracks, files), message);
	}
});
