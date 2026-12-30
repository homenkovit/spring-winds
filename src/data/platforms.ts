export interface Platform {
	id: "spotify" | "youtube-music" | "apple-music" | "bandcamp";
	name: string;
	href?: string;
}

/** PLACEHOLDER: three addresses have to come from the band. */
export const platforms: Platform[] = [
	{ id: "spotify", name: "Spotify" },
	{ id: "youtube-music", name: "YouTube Music" },
	{ id: "apple-music", name: "Apple Music" },
	{ id: "bandcamp", name: "Bandcamp", href: "https://springwinds.bandcamp.com/" },
];
