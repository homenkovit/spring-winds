import style from "../styles/rss.css?raw";

/** At an address of its own, because the offline copy takes every style from the build's folder. */
export const GET = () => new Response(style, { headers: { "Content-Type": "text/css" } });
