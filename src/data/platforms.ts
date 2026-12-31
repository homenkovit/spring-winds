export interface Platform {
	id: "spotify" | "youtube-music" | "apple-music" | "bandcamp";
	name: string;
	href?: string;
}

export const platforms: Platform[] = [
	{
		id: "spotify",
		name: "Spotify",
		href: "https://open.spotify.com/artist/42s2dYz7ozurg76dj1BRcm",
	},
	{
		id: "youtube-music",
		name: "YouTube Music",
		href: "https://music.youtube.com/channel/UCVgzs6yoRX4wrjH_0VSgdEw",
	},
	{
		id: "apple-music",
		name: "Apple Music",
		href: "https://music.apple.com/artist/spring-winds/1474239019",
	},
	{ id: "bandcamp", name: "Bandcamp", href: "https://springwinds.bandcamp.com/" },
];
