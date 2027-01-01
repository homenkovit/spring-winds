import { getImage } from "astro:assets";
import { render } from "astro:content";
import type { APIRoute } from "astro";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { band } from "../data/band";
import { feed } from "../data/feed";
import { html } from "../player/elements/html";

const container = await AstroContainer.create();

/** Readers show the text on their own pages, where paths of this site lead nowhere. */
const withFullAddresses = (markup: string, site?: URL) =>
	markup.replace(/(?<= (?:href|src)=")\/[^"]*/g, (path) => new URL(path, site).href);

const picture = (src: string) => html`<p><img src="${src}" alt=""></p>`;

/** News without a card have no title, which RSS allows. */
async function contents(item: (typeof feed)[number]) {
	if ("release" in item) {
		const { title, kind, cover } = item.release;
		const announcement = item.announcement?.trim().split("\n") ?? [];
		return {
			title: `${title} (${kind})`,
			text: html`${picture(cover.src)}${announcement.map((line) => html`<p>${line}</p>`)}`,
		};
	}
	const { link } = item.news.data;
	const { Content } = await render(item.news);
	const card =
		link &&
		html`${link.image !== undefined && picture((await getImage({ src: link.image })).src)}<p><a href="${link.url}">${link.title}</a>, ${link.source}</p>`;
	return { title: link?.title, text: `${await container.renderToString(Content)}${card ?? ""}` };
}

export const GET: APIRoute = async ({ site }) => {
	const items = await Promise.all(
		feed.map(async (item) => {
			const { title, text } = await contents(item);
			const address = new URL(item.path, site).href;
			return html`
				<item>
					${title !== undefined && html`<title>${title}</title>`}
					<link>${address}</link>
					<guid>${address}</guid>
					<pubDate>${new Date(item.date).toUTCString()}</pubDate>
					<description>${withFullAddresses(String(text), site)}</description>
				</item>
			`;
		}),
	);
	return new Response(
		String(html`
			<?xml version="1.0" encoding="UTF-8"?>
			<?xml-stylesheet type="text/css" href="/rss.css"?>
			<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
				<channel>
					<title>${band.name}</title>
					<link>${String(site)}</link>
					<description>News and releases of ${band.name}</description>
					<language>en</language>
					<atom:link href="${new URL("/rss.xml", site).href}" rel="self" type="application/rss+xml"/>
					${items}
				</channel>
			</rss>
		`).trim(),
	);
};
