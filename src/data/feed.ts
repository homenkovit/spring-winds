import { news } from "./news";
import { catalog, releases } from "./releases";
import { singles } from "./singles";

/** News and singles have no pages of their own, so they are shown by their place on the home page. */
const onHomePage = <Item>(id: string, item: Item) => ({ ...item, id, path: `/#${id}` });

/** Newest first. On the same day the news come before the release, because the sort is stable. */
export const feed = [
	...news.map((item) => onHomePage(`news-${item.id}`, { date: item.data.date, news: item })),
	...releases.map(({ date, announcement }, index) => ({
		id: undefined,
		date,
		path: catalog[index].url,
		release: catalog[index],
		song: undefined,
		announcement,
	})),
	...singles.map((single) => onHomePage(`single-${single.id}`, single)),
].toSorted((a, b) => b.date.localeCompare(a.date));
