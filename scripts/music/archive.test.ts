import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { zip } from "./archive.ts";

test("names in an archive are marked as Unicode", {
	skip: process.platform !== "darwin",
}, async () => {
	const folder = await mkdtemp(join(tmpdir(), "music-test-"));
	try {
		const song = join(folder, "song");
		const output = join(folder, "archive.zip");
		await writeFile(song, "la");
		await zip("The Band - Sway", [{ name: "01 Весна.mp3", from: song }], output);
		const archive = await readFile(output);
		const NAME_IS_UNICODE = 1 << 11;
		assert.ok(archive.readUInt16LE(6) & NAME_IS_UNICODE);
		assert.ok(archive.includes("The Band - Sway/01 Весна.mp3"));
	} finally {
		await rm(folder, { recursive: true });
	}
});
