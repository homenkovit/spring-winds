import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

// Objects are strict, so a misspelt optional field fails the build instead of being ignored.
// Checks that need several files at once are in src/data/assemble.ts.

const text = z.string().trim().min(1);

// Unquoted, YAML would turn 2019-02-31 into March 3 without a word.
const date = z.iso.date({
	error: 'must be a real date in quotes, such as "2019-03-01"',
});

/** The folder's name is the entry's id and its address on the site. */
const folderName = ({ entry }: { entry: string }) => entry.split("/")[0];

const releases = defineCollection({
	loader: glob({
		base: "./src/content/releases",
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
		}),
});

/** Tracks live in their release's folder. The body is the lyrics, as plain text. */
const tracks = defineCollection({
	loader: glob({
		base: "./src/content/releases",
		pattern: "*/*.md",
		generateId: ({ entry }) => entry.replace(/\.md$/, ""),
	}),
	schema: z.strictObject({
		title: text,
		// The path is also the address, where "?", "#" and "%" have a meaning of their own.
		audio: z.string().regex(/^\/audio\/[\w./-]+\.mp3$/, {
			error: 'must look like "/audio/name.mp3", with only a-z, A-Z, 0-9, ".", "_" and "-" in names',
		}),
		/** Seconds. Shown until the browser has read the real duration. */
		duration: z.number().positive(),
	}),
});

/** The body is the text of the news. */
const news = defineCollection({
	loader: glob({ base: "./src/content/news", pattern: "**/*.md" }),
	schema: z.strictObject({ date }),
});

const photos = defineCollection({
	loader: glob({
		base: "./src/content/photos",
		pattern: "*/*.{yaml,yml}",
		generateId: folderName,
	}),
	schema: ({ image }) =>
		z.strictObject({
			title: text,
			place: text,
			date,
			photos: z.array(z.strictObject({ image: image(), alt: text })).min(1),
		}),
});

export const collections = { releases, tracks, news, photos };
