// Descriptions for search engines, in the words of schema.org.

import type { assembleReleases } from "./assemble";
import type { Band } from "./band";

type Release = ReturnType<typeof assembleReleases>[number];

export const SCHEMA = "https://schema.org";
const absolute = (path: string, site: string) => new URL(path, site).href;

/** The same `@id` everywhere tells that it is one band. */
const bandReference = ({ name }: Band, site: string) => ({
	"@type": "MusicGroup",
	"@id": absolute("/#band", site),
	name,
	url: absolute("/", site),
});

export const homeData = (band: Band, site: string) => [
	{ "@type": "WebSite", name: band.name, url: absolute("/", site) },
	{
		...bandReference(band, site),
		description: band.description,
		foundingDate: band.foundedIn,
		foundingLocation: band.city && { "@type": "Place", name: band.city },
		sameAs: band.profiles,
	},
];

export const breadcrumbs = (pages: { name: string; path: string }[], site: string) => ({
	"@type": "BreadcrumbList",
	itemListElement: pages.map(({ name, path }, index) => ({
		"@type": "ListItem",
		position: index + 1,
		name,
		item: absolute(path, site),
	})),
});

export const releaseData = (
	release: Release,
	band: Band,
	{ page, links, image, site }: { page: string; links: string[]; image: string; site: string },
) => {
	const byArtist = bandReference(band, site);
	const url = absolute(page, site);
	return [
		{
			"@type": "MusicAlbum",
			"@id": `${url}#release`,
			name: release.title,
			url,
			image: absolute(image, site),
			datePublished: release.date,
			albumReleaseType: `${SCHEMA}/${release.kind}Release`,
			byArtist,
			sameAs: links,
			numTracks: release.tracks.length,
			track: release.tracks.map(({ title, audio, lyrics, language = "en" }, index) => ({
				"@type": "MusicRecording",
				position: index + 1,
				name: title,
				duration: `PT${Math.round(audio.duration)}S`,
				inLanguage: lyrics === "" ? undefined : language,
				isAccessibleForFree: true,
				url,
				byArtist: { "@id": byArtist["@id"] },
			})),
		},
		breadcrumbs(
			[
				{ name: "Releases", path: "/releases/" },
				{ name: release.title, path: page },
			],
			site,
		),
	];
};
