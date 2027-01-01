import { type CollectionEntry, getCollection } from "astro:content";
import type { CatalogRelease } from "../player/catalog";
import { checkCover } from "./assemble";
import { pageCover } from "./page-cover";
import { catalog, platformLinks } from "./releases";

const toSingle = async ({ id, data }: CollectionEntry<"singles">) => {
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
		cover: await pageCover(cover),
		archives: undefined,
		tracks: [track],
	};
	return { id, date, release, song: trackId, announcement: data.announcement };
};

/** Each looks like a release but plays its song from the album, and its title leads there. */
export const singles = await Promise.all((await getCollection("singles")).map(toSingle));
