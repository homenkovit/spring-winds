import assert from "node:assert/strict";
import { test } from "node:test";
import {
	assembleAlbums,
	assembleNews,
	assembleReleases,
	checkContentFiles,
	cleanLyrics,
} from "./assemble.ts";

const cover = { src: "/cover.jpg", width: 512, height: 512, format: "jpg" };
const release = (id: string, date: string, image = cover) => ({
	id,
	data: { title: id, kind: "EP" as const, date, cover: image },
});
const track = (id: string) => ({ id, data: { title: id, audio: "/audio/a.mp3", duration: 1 } });

test("releases go newest first, tracks by number", () => {
	const result = assembleReleases(
		[release("old", "2019-01-01"), release("new", "2020-01-01")],
		[track("old/02-b"), track("new/01-c"), track("old/01-a")],
	);
	assert.deepEqual(
		result.map(({ slug, tracks }) => [slug, tracks.map(({ id }) => id)]),
		[
			["new", ["new/01-c"]],
			["old", ["old/01-a", "old/02-b"]],
		],
	);
});

test("rejects files that do not fit together", () => {
	const one = [release("one", "2020-01-01")];
	const cases: [RegExp, ReturnType<typeof release>[], string[]][] = [
		[/no release.yaml/, one, ["one/01-a", "two/01-a"]],
		[/has no tracks/, one, []],
		[/starting with "02-"/, one, ["one/01-a", "one/03-b"]],
		[/starting with "02-"/, one, ["one/01-a", "one/01-b"]],
		[/starting with "01-"/, one, ["one/intro"]],
		[/file name may have only/, one, ["one/01-who?"]],
		[/file name may have only/, one, ["one/01-no #1"]],
		[/folder name/, [release("My EP", "2020-01-01")], ["My EP/01-a"]],
		[/square JPEG/, [release("one", "2020-01-01", { ...cover, width: 600 })], ["one/01-a"]],
		[/square JPEG/, [release("one", "2020-01-01", { ...cover, format: "png" })], ["one/01-a"]],
	];
	for (const [message, releases, tracks] of cases) {
		assert.throws(() => assembleReleases(releases, tracks.map(track)), message);
	}
});

test("rejects files the collections would skip", () => {
	const good = [
		".DS_Store",
		"releases/one/.DS_Store",
		"releases/one/release.yaml",
		"releases/one/cover.jpg",
		"releases/one/01-a.md",
		"news/first.md",
		"photos/live/album.yaml",
		"photos/live/1.jpg",
	];
	checkContentFiles(good);

	const cases: [RegExp, string][] = [
		[/does not belong/, "releases/one/02-b.markdown"],
		[/does not belong/, "releases/one/02-b.MD"],
		[/does not belong/, "releases/one/disc-2/01-a.md"],
		[/does not belong/, "releases/01-a.md"],
		[/does not belong/, "news/second.markdown"],
		[/does not belong/, "photos/live/album.json"],
		[/does not belong/, "photos/1.jpg"],
		[/does not belong/, "concerts/one.md"],
		[/no .yaml file/, "photos/new/1.jpg"],
		[/no .yaml file/, "releases/new/cover.jpg"],
	];
	for (const [message, path] of cases) {
		assert.throws(() => checkContentFiles([...good, path]), message, path);
	}
});

test("lyrics keep their spaces and empty lines", () => {
	assert.equal(cleanLyrics("\n\n  One\n\tTwo\r\n\n\nThree  \n\n"), "  One\n\tTwo\n\n\nThree");
	assert.equal(cleanLyrics("\n"), "");
});

test("news go newest first and must have a text", () => {
	const item = (id: string, date: string, body = "Text") => ({ id, body, data: { date } });
	const news = [item("old", "2019-01-01"), item("new", "2020-01-01")];
	assert.deepEqual(
		assembleNews(news).map(({ id }) => id),
		["new", "old"],
	);
	assert.throws(
		() => assembleNews([...news, item("empty", "2021-01-01", "\n \n")]),
		/"empty" has no text/,
	);
});

test("albums go newest first, and names of photos fit into an address", () => {
	const album = (id: string, date: string, ...names: string[]) => ({
		id,
		data: { date, photos: names.map((name) => ({ name })) },
	});
	const sorted = assembleAlbums([
		album("old", "2019-10-19", "stage"),
		album("new", "2020-01-12", "stage", "singer_2"),
	]);
	assert.deepEqual(
		sorted.map(({ id }) => id),
		["new", "old"],
	);
	assert.throws(() => assembleAlbums([album("Live!", "2020-01-12", "stage")]), /folder name/);
	assert.throws(() => assembleAlbums([album("live", "2020-01-12", "my photo")]), /"my photo"/);
	assert.throws(() => assembleAlbums([album("live", "2020-01-12", "a", "a")]), /two photos/);
});
