import { news } from "./news";
import { catalog, releases } from "./releases";
import { singles } from "./singles";

/** Newest first. On the same day the news come before the release, because the sort is stable. */
export const feed = [
	...news.map((item) => ({ date: item.data.date, news: item })),
	...releases.map(({ date, announcement }, index) => ({
		date,
		release: catalog[index],
		song: undefined,
		announcement,
	})),
	...singles,
].toSorted((a, b) => b.date.localeCompare(a.date));
