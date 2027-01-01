import type { APIRoute } from "astro";
import { albums } from "../data/photos";
import { catalog } from "../data/releases";

const paths = [
	"/",
	"/releases/",
	...catalog.map(({ url }) => url),
	"/photo/",
	...albums.map(({ id }) => `/photo/${id}/`),
	"/rss/",
];

export const GET: APIRoute = ({ site }) =>
	new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((path) => `<url><loc>${new URL(path, site)}</loc></url>`).join("\n")}
</urlset>
`);
