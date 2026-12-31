// Turns WAV masters into the files of the site. The name of each file has a hash of all that it is
// made from and stored with, so a file that exists is up to date and a changed one gets a new address.

import { createHash } from "node:crypto";
import { createReadStream, existsSync } from "node:fs";
import { mkdir, rename, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { pipeline } from "node:stream/promises";
import type { ReleaseAudio, TrackAudio } from "../../src/data/assemble.ts";
import { RECORDINGS } from "../../src/data/recordings.ts";
import { type AudioFormat, downloadName, safeFileName } from "../../src/player/format.ts";
import { zip } from "./archive.ts";
import type { ReleaseContent } from "./content.ts";
import { run } from "./run.ts";

export interface StoredFile {
	/** Inside `recordings` and in the storage alike. */
	path: string;
	type: string;
	/** The name under which a visitor saves it. The Opus files are only for playback. */
	saveAs?: string;
}

interface Format {
	extension: string;
	type: string;
	hasCover: boolean;
	encoding: string[];
}

const FORMATS: Record<AudioFormat | "opus", Format> = {
	opus: {
		// Not Ogg: Safari shows a wrong length and position in it, https://bugs.webkit.org/show_bug.cgi?id=293310
		extension: "mp4",
		type: "audio/mp4",
		hasCover: false,
		encoding: ["-c:a", "libopus", "-b:a", "160k", "-movflags", "+faststart", "-f", "mp4"],
	},
	mp3: {
		extension: "mp3",
		type: "audio/mpeg",
		hasCover: true,
		// Windows does not read the newer version 2.4 of the tags in full.
		encoding: ["-c:a", "libmp3lame", "-b:a", "320k", "-id3v2_version", "3", "-f", "mp3"],
	},
	flac: {
		extension: "flac",
		type: "audio/flac",
		hasCover: true,
		encoding: ["-c:a", "flac", "-compression_level", "8", "-f", "flac"],
	},
	wav: {
		extension: "wav",
		type: "audio/wav",
		hasCover: false,
		encoding: ["-c:a", "copy", "-f", "wav"],
	},
};

const COVER = ["-map", "1:v", "-c:v", "copy", "-disposition:v", "attached_pic"];

interface Source {
	path: string;
	hash: string;
}

export async function makeRelease(release: ReleaseContent, artist: string, masters: string[]) {
	const cover = await readSource(release.cover);
	const files: StoredFile[] = [];
	const audio: ReleaseAudio = { tracks: {} };

	for (const [index, { id }] of release.tracks.entries()) {
		const track = await makeTrack(release, index, artist, await readSource(masters[index]), cover);
		audio.tracks[id] = track.audio;
		files.push(...track.files);
	}
	if (release.tracks.length > 1) {
		const archive = (format: AudioFormat) =>
			makeArchive(release, format, artist, audio.tracks, cover);
		const [mp3, flac, wav] = [await archive("mp3"), await archive("flac"), await archive("wav")];
		audio.archives = { mp3: mp3.path, flac: flac.path, wav: wav.path };
		files.push(mp3, flac, wav);
	}
	return { audio, files };
}

async function makeTrack(
	release: ReleaseContent,
	index: number,
	artist: string,
	master: Source,
	cover: Source,
): Promise<{ audio: TrackAudio; files: StoredFile[] }> {
	const { id, title } = release.tracks[index];
	const tags = [
		`title=${title}`,
		`artist=${artist}`,
		`album=${release.title}`,
		`album_artist=${artist}`,
		`date=${release.year}`,
		`track=${index + 1}/${release.tracks.length}`,
	].flatMap((tag) => ["-metadata", tag]);

	async function make(name: AudioFormat | "opus"): Promise<StoredFile> {
		const { extension, type, hasCover, encoding } = FORMATS[name];
		const saveAs = name === "opus" ? undefined : downloadName({ artist, title }, name);
		const sources = hasCover ? [master, cover] : [master];
		const args = [
			...["-map", "0:a", "-map_metadata", "-1"],
			...(hasCover ? COVER : []),
			...encoding,
			...(name === "opus" ? [] : tags),
		];
		const version = hash([sources.map((source) => source.hash), args, type, saveAs]);
		const path = `${release.slug}/${id}.${version}.${extension}`;
		await create(path, (output) =>
			run("ffmpeg", [
				// Without -xerror a master that was copied only in part makes a shorter song.
				...["-v", "error", "-xerror", "-nostdin", "-y"],
				...sources.flatMap((source) => ["-i", source.path]),
				...args,
				output,
			]),
		);
		return { path, type, saveAs };
	}

	const [duration, opus, mp3, flac, wav] = await Promise.all([
		readDuration(master.path),
		make("opus"),
		make("mp3"),
		make("flac"),
		make("wav"),
	]);
	return {
		audio: { duration, opus: opus.path, mp3: mp3.path, flac: flac.path, wav: wav.path },
		files: [opus, mp3, flac, wav],
	};
}

async function makeArchive(
	{ slug, title, tracks }: ReleaseContent,
	format: AudioFormat,
	artist: string,
	audio: ReleaseAudio["tracks"],
	cover: Source,
): Promise<StoredFile> {
	const type = "application/zip";
	const saveAs = downloadName({ artist, title, zip: true }, format);
	const folder = safeFileName(`${artist} - ${title}`);
	const songs = tracks.map((track, index) => ({
		name: safeFileName(`${String(index + 1).padStart(2, "0")} ${track.title}.${format}`),
		from: join(RECORDINGS, audio[track.id][format]),
	}));
	const version = hash([folder, songs, cover.hash, type, saveAs]);
	const path = `${slug}/${slug}-${format}.${version}.zip`;
	await create(path, (output) =>
		zip(folder, [...songs, { name: "cover.jpg", from: cover.path }], output),
	);
	return { path, type, saveAs };
}

/** An interrupted run must not leave half a file under the final name. */
async function create(path: string, make: (output: string) => Promise<unknown>) {
	const output = join(RECORDINGS, path);
	if (existsSync(output)) return;
	await mkdir(dirname(output), { recursive: true });
	const unfinished = `${output}.unfinished`;
	await rm(unfinished, { force: true });
	try {
		await make(unfinished);
	} catch (error) {
		await rm(unfinished, { force: true });
		throw new Error(`Could not make ${path}.\n${(error as Error).message}`);
	}
	await rename(unfinished, output);
	console.log(`  made ${path}`);
}

async function readDuration(path: string): Promise<number> {
	const seconds = await run("ffprobe", [
		...["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0"],
		path,
	]);
	if (!(Number(seconds) > 0)) throw new Error(`There is no sound in ${path}.`);
	return Math.round(Number(seconds) * 100) / 100;
}

const hash = (parts: unknown[]) =>
	createHash("sha256").update(JSON.stringify(parts)).digest("hex").slice(0, 10);

async function readSource(path: string): Promise<Source> {
	const sha = createHash("sha256");
	await pipeline(createReadStream(path), sha);
	return { path, hash: sha.digest("hex") };
}
