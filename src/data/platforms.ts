export interface Platform {
	id: "spotify" | "youtube-music" | "apple-music" | "bandcamp";
	name: string;
	/** The band's page there. A platform without an address is left out of the header. */
	href?: string;
}

/** In the order of the mockups. PLACEHOLDER: three addresses have to come from the band. */
export const platforms: Platform[] = [
	{ id: "spotify", name: "Spotify" },
	{ id: "youtube-music", name: "YouTube Music" },
	{ id: "apple-music", name: "Apple Music" },
	{ id: "bandcamp", name: "Bandcamp", href: "https://springwinds.bandcamp.com/" },
];
