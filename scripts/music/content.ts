import { readdir, readFile } from "node:fs/promises";
import { parseFrontmatter } from "astro/markdown";
import { checkCover, fileName, releaseTracks } from "../../src/data/assemble.ts";
import { contentDir } from "../../src/data/content-dir.ts";
import { run } from "./run.ts";

export const RELEASES = `${contentDir}/releases`;

export interface ReleaseContent {
	slug: string;
	title: string;
	year: string;
	cover: string;
	/** In playing order. The id is the file's name without the extension. */
	tracks: { id: string; title: string }[];
}

/** Checks what the build would reject only after the upload. */
export async function readRelease(slug: string): Promise<ReleaseContent> {
	const folder = `${RELEASES}/${slug}`;
	const files = await readdir(folder).catch(() => {
		throw new Error(`There is no release "${slug}" in ${RELEASES}.`);
	});
	const release = parseFrontmatter(
		`---\n${await readFile(`${folder}/release.yaml`, "utf8")}\n---`,
	).frontmatter;
	const cover = `${folder}/${text(release.cover, `cover in ${folder}/release.yaml`)}`;
	checkCover(slug, await readImage(cover));

	const entries = await Promise.all(
		files
			.filter((name) => name.endsWith(".md"))
			.map(async (name) => {
				const { frontmatter } = parseFrontmatter(await readFile(`${folder}/${name}`, "utf8"));
				const title = text(frontmatter.title, `title in ${folder}/${name}`);
				return { id: `${slug}/${name.replace(/\.md$/, "")}`, data: { title } };
			}),
	);
	return {
		slug,
		title: text(release.title, `title in ${folder}/release.yaml`),
		year: text(release.date, `date in ${folder}/release.yaml`).slice(0, 4),
		cover,
		tracks: releaseTracks(slug, entries).map(({ id, title }) => ({ id: fileName(id), title })),
	};
}

function text(value: unknown, what: string): string {
	if (typeof value === "string" && value.trim() !== "") return value.trim();
	throw new Error(`There is no ${what}, or it is not a text.`);
}

async function readImage(path: string) {
	const [codec, width, height] = (
		await run("ffprobe", [
			...["-v", "error", "-select_streams", "v:0"],
			...["-show_entries", "stream=codec_name,width,height", "-of", "csv=p=0"],
			path,
		])
	)
		.trim()
		.split(",");
	return {
		format: codec === "mjpeg" ? "jpg" : codec,
		width: Number(width),
		height: Number(height),
	};
}
