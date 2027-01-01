import assert from "node:assert/strict";
import { test } from "node:test";
import { homeData, releaseData } from "./structured-data.ts";

const site = "https://example.com";
const band = {
	name: "The Band",
	description: "A band.",
	birthplace: "Galway",
	foundedIn: "2010",
	email: "band@example.com",
	profiles: ["https://example.org/band"],
};

test("a release describes its songs and names the same band as the home page", () => {
	const audio = { duration: 61.4, opus: "a.mp4", mp3: "a.mp3", flac: "a.flac", wav: "a.wav" };
	const track = { id: "one/01-a", title: "A", audio, lyrics: "La" };
	const release = {
		slug: "one",
		title: "One",
		kind: "EP" as const,
		date: "2020-01-02",
		cover: { src: "/cover.jpg", width: 512, height: 512, format: "jpg" },
		notUploaded: undefined,
		archives: undefined,
		tracks: [
			track,
			{ ...track, id: "one/02-b", title: "B", language: "ru" },
			{ ...track, id: "one/03-c", title: "C", lyrics: "" },
		],
	};
	const data = releaseData(release, band, {
		page: "/releases/one/",
		links: ["https://open.spotify.com/album/1"],
		image: "/small.jpg",
		site,
	});
	const [album] = JSON.parse(JSON.stringify(data));
	assert.equal(album.albumReleaseType, "https://schema.org/EPRelease");
	assert.equal(album.image, "https://example.com/small.jpg");
	assert.deepEqual(album.sameAs, ["https://open.spotify.com/album/1"]);
	assert.deepEqual(
		album.track.map((song: Record<string, unknown>) => [song.name, song.duration, song.inLanguage]),
		[
			["A", "PT61S", "en"],
			["B", "PT61S", "ru"],
			["C", "PT61S", undefined],
		],
	);

	const [, group] = homeData(band, site);
	assert.equal(album.byArtist["@id"], (group as { "@id": string })["@id"]);
});
