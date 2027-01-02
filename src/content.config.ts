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
const audioPath = (extension: string) =>
	z.string().regex(new RegExp(`^(/audio/)?\\w[\\w./-]*\\.${extension}$`), {
		error: `must look like "release/name.${extension}" or, for a file in "public", "/audio/name.${extension}", with only a-z, A-Z, 0-9, ".", "_" and "-" in names`,
	});
const zip = audioPath("zip");

/** The file's name is the photo's part of the address, and `image()` does not keep it. */
const withFileName = (photo: unknown) => {
	const image = (photo as { image?: unknown } | null)?.image;
	if (typeof image !== "string") return photo;
	return { ...(photo as object), name: image.replace(/^.*\//, "").replace(/\.\w+$/, "") };
};

/** What the band wrote when it came out, for the home page. */
const announcement = text.optional();

const platformAddresses = { spotify: z.url().optional(), appleMusic: z.url().optional() };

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
			...platformAddresses,
			announcement,
		}),
});

/** The body is the lyrics, as plain text, and may have the time of each line. */
const tracks = defineCollection({
	loader: glob({
		base: `${contentDir}/releases`,
		pattern: "*/*.md",
		generateId: ({ entry }) => entry.replace(/\.md$/, ""),
	}),
	schema: z.strictObject({
		title: text,
		/** Of the lyrics. */
		language: z
			.string()
			.regex(/^[a-z]{2}$/, { error: 'must be a code such as "ru"' })
			.optional(),
	}),
});

/** Written by `pnpm music`. */
const audio = defineCollection({
	loader: glob({
		base: `${contentDir}/releases`,
		pattern: "*/audio.json",
		generateId: folderName,
	}),
	schema: z.strictObject({
		/** The files are only on the computer that made them. */
		notUploaded: z.literal(true).optional(),
		tracks: z.record(
			z.string(),
			z.strictObject({
				/** Seconds. */
				duration: z.number().positive(),
				opus: audioPath("mp4"),
				mp3: audioPath("mp3"),
				flac: audioPath("flac"),
				wav: audioPath("wav"),
			}),
		),
		archives: z.strictObject({ mp3: zip, flac: zip, wav: zip }).optional(),
	}),
});

const news = defineCollection({
	loader: glob({ base: `${contentDir}/news`, pattern: "**/*.md" }),
	schema: ({ image }) =>
		z.strictObject({
			date,
			/** Shown as a card. Kept here, because pages and pictures on other sites disappear. */
			link: z
				.strictObject({
					url: z.url({ protocol: /^https?$/ }),
					title: text,
					source: text,
					image: image().optional(),
				})
				.optional(),
		}),
});

/** Songs of an album that came out before it. The album has their audio and lyrics. */
const singles = defineCollection({
	loader: glob({
		base: `${contentDir}/singles`,
		pattern: "*/*.{yaml,yml}",
		generateId: folderName,
	}),
	schema: ({ image }) =>
		z.strictObject({ track: text, date, cover: image(), ...platformAddresses, announcement }),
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

export const collections = { releases, tracks, audio, singles, news, photos };
