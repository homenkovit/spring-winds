export interface Platform {
	id:
		| "spotify"
		| "youtube-music"
		| "apple-music"
		| "bandcamp"
		| "instagram"
		| "youtube"
		| "facebook"
		| "deezer"
		| "tidal"
		| "soundcloud"
		| "yandex-music";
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

/** Behind "more" in the header. */
export const morePlatforms: Platform[] = [
	{ id: "instagram", name: "Instagram", href: "https://www.instagram.com/springwindsband/" },
	{ id: "youtube", name: "YouTube", href: "https://www.youtube.com/@springwindsband" },
	{ id: "facebook", name: "Facebook", href: "https://www.facebook.com/springwindsgroup/" },
	{ id: "deezer", name: "Deezer", href: "https://www.deezer.com/artist/70430862" },
	{ id: "tidal", name: "TIDAL", href: "https://tidal.com/artist/16393164" },
	{ id: "soundcloud", name: "SoundCloud", href: "https://soundcloud.com/springwinds" },
	{ id: "yandex-music", name: "Yandex Music", href: "https://music.yandex.ru/artist/7770241" },
];
