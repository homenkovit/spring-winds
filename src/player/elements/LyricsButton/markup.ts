import { html } from "../html";
import { icon } from "../Icon/markup";

interface LyricsButtonOptions {
	name: string;
	class: string;
}

/** Opens the songLyrics() in the same list item. */
export const lyricsButton = ({ name, class: className }: LyricsButtonOptions) => html`
	<lyrics-button>
		<button
			class="${className}"
			type="button"
			aria-label="Lyrics of ${name}"
			aria-expanded="false"
		>${icon("lyrics")}</button>
	</lyrics-button>
`;

interface SongLyricsOptions {
	/** The text itself, or the address to load it from when it is opened. */
	from: { text: string } | { url: string };
	open: boolean;
	class: string;
}

export const songLyrics = ({ from, open, class: className }: SongLyricsOptions) => html`
	<div
		class="${className}"
		data-song-lyrics
		${"url" in from && html`data-src="${from.url}"`}
		${!open && html`hidden="until-found"`}
	>${"text" in from && from.text}</div>
`;
