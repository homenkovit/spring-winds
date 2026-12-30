import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { contentDir } from "./data/content-dir";

const text = z.string().trim().min(1);

// Unquoted, YAML would turn 2019-02-31 into March 3 without a word.
const date = z.iso.date({
	error: 'must be a real date in quotes, such as "2019-03-01"',
});

const folderName = ({ entry }: { entry: string }) => entry.split("/")[0];

// The path is also the address, where "?", "#" and "%" have a meaning of their own.
const audioPath = (extension: "mp3" | "flac" | "zip") =>
	z.string().regex(new RegExp(`^/audio/[\\w./-]+\\.${extension}$`), {
		error: `must look like "/audio/name.${extension}", with only a-z, A-Z, 0-9, ".", "_" and "-" in names`,
	});

/** The file's name is the photo's part of the address, and `image()` does not keep it. */
const withFileName = (photo: unknown) => {
	const image = (photo as { image?: unknown } | null)?.image;
	if (typeof image !== "string") return photo;
	return { ...(photo as object), name: image.replace(/^.*\//, "").replace(/\.\w+$/, "") };
};

const releases = defineCollection({
	loader: glob({
		base: `${contentDir}/releases`,
		pattern: "*/*.{yaml,yml}",
		generateId: folderName,
	}),
	schema: ({ image }) =>
		z.strictObject({
			title: text,
			kind: z.enum(["Single", "EP", "Album"]),
			date,
			cover: image(),
			spotify: z.url().optional(),
			appleMusic: z.url().optional(),
			archives: z.strictObject({ mp3: audioPath("zip"), flac: audioPath("zip") }).optional(),
		}),
});

/** The body is the lyrics, as plain text. */
const tracks = defineCollection({
	loader: glob({
		base: `${contentDir}/releases`,
		pattern: "*/*.md",
		generateId: ({ entry }) => entry.replace(/\.md$/, ""),
	}),
	schema: z.strictObject({
		title: text,
		audio: audioPath("mp3"),
		flac: audioPath("flac").optional(),
		/** Seconds. */
		duration: z.number().positive(),
		/** Of the lyrics. */
		language: z
			.string()
			.regex(/^[a-z]{2}$/, { error: 'must be a code such as "ru"' })
			.optional(),
	}),
});

const news = defineCollection({
	loader: glob({ base: `${contentDir}/news`, pattern: "**/*.md" }),
	schema: z.strictObject({ date }),
});

const photos = defineCollection({
	loader: glob({
		base: `${contentDir}/photos`,
		pattern: "*/*.{yaml,yml}",
		generateId: folderName,
	}),
	schema: ({ image }) =>
		z.strictObject({
			title: text,
			place: text,
			date,
			photographer: z.strictObject({ name: text, url: z.url() }).optional(),
			photos: z
				.array(
					z.preprocess(withFileName, z.strictObject({ image: image(), alt: text, name: text })),
				)
				.min(1),
		}),
});

export const collections = { releases, tracks, news, photos };
