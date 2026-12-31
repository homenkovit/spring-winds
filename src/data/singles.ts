import { getCollection } from "astro:content";
import type { CatalogRelease } from "../player/catalog";
import { checkCover } from "./assemble";
import { catalog, platformLinks } from "./releases";

/** Each looks like a release but plays its song from the album, and its title leads there. */
export const singles = (await getCollection("singles")).map(({ id, data }) => {
	const { track: trackId, date, cover } = data;
	checkCover(id, cover);
	const album = catalog.find(({ tracks }) => tracks.some((track) => track.id === trackId));
	const track = album?.tracks.find((track) => track.id === trackId);
	if (!album || !track) {
		throw new Error(`Single "${id}": there is no track "${trackId}" in src/content/releases.`);
	}
	const release: CatalogRelease = {
		...album,
		title: track.title,
		kind: "Single",
		year: date.slice(0, 4),
		links: platformLinks(data),
		cover: { src: cover.src, size: cover.width },
		archives: undefined,
		tracks: [track],
	};
	return { date, release, song: trackId, announcement: data.announcement };
});
