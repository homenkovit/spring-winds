import type { APIRoute } from "astro";
import { band } from "../data/band";

export const GET: APIRoute = () =>
	new Response(
		JSON.stringify({
			name: band.name,
			start_url: "/",
			display: "standalone",
			background_color: "#160021",
			theme_color: "#160021",
			icons: [
				{ src: "/icon.png", sizes: "192x192", type: "image/png" },
				{ src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
			],
		}),
	);
