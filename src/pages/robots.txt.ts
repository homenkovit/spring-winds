import type { APIRoute } from "astro";

/** The lyrics are on the pages of releases too, and only those should be found. */
export const GET: APIRoute = ({ site }) =>
	new Response(`User-agent: *
Disallow: /lyrics/

Sitemap: ${new URL("/sitemap.xml", site)}
`);
