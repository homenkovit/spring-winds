export interface Platform {
	id: "spotify" | "youtube-music" | "apple-music" | "bandcamp";
	name: string;
	href?: string;
}

/** PLACEHOLDER: three addresses lead to the services themselves until the band sends its pages. */
export const platforms: Platform[] = [
	{ id: "spotify", name: "Spotify", href: "https://open.spotify.com/" },
	{ id: "youtube-music", name: "YouTube Music", href: "https://music.youtube.com/" },
	{ id: "apple-music", name: "Apple Music", href: "https://music.apple.com/" },
	{ id: "bandcamp", name: "Bandcamp", href: "https://springwinds.bandcamp.com/" },
];
