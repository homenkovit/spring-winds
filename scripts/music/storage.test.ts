import assert from "node:assert/strict";
import { test } from "node:test";
import { attachment, connectStorage } from "./storage.ts";

test("the name of a saved file may have any letters", () => {
	assert.equal(
		attachment("Spring Winds - Don't Go (MP3).zip"),
		"attachment; filename*=UTF-8''Spring%20Winds%20-%20Don%27t%20Go%20%28MP3%29.zip",
	);
	assert.match(attachment("Весна.wav"), /''%D0%92%D0%B5%D1%81%D0%BD%D0%B0\.wav$/);
});

test("missing settings are named", () => {
	assert.throws(() => connectStorage({ R2_BUCKET: "music" }), /R2_ENDPOINT, R2_ACCESS_KEY_ID/);
});
