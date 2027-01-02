import { LYRICS_FAILED, loadLyrics, plainLyrics } from "../../lyrics";
import { ConnectedElement } from "../connected-element";

class LyricsButton extends ConnectedElement {
	protected connect() {
		const button = this.find("button");
		const song = this.closest("li");
		const text = song?.querySelector<HTMLElement>("[data-song-lyrics]");
		if (!song || !text) throw new Error("<lyrics-button> has no lyrics to open.");

		const showState = (open: boolean) => button.setAttribute("aria-expanded", String(open));
		// The text may have been opened before this script ran.
		showState(text.hidden === false);
		this.on(button, "click", () => {
			const open = text.hidden !== false;
			text.hidden = open ? false : "until-found";
			showState(open);
			if (open) this.#load(text);
			// Closed from the middle of the text, the row would be left far above the screen.
			else song.scrollIntoView({ block: "nearest" });
		});
		// The browser's search on the page found something in the closed text and opens it.
		this.on(text, "beforematch", () => showState(true));
	}

	async #load(text: HTMLElement) {
		const { src } = text.dataset;
		if (!src) return;
		// Without it the next opening does not load again. After a failure it should.
		delete text.dataset.src;
		text.textContent = "Loading…";
		const lyrics = await loadLyrics(src);
		if (lyrics === undefined) {
			text.textContent = LYRICS_FAILED;
			text.dataset.src = src;
			return;
		}
		text.textContent = plainLyrics(lyrics);
		// Not before: a Russian voice must not read the messages in English.
		if (text.dataset.language) text.lang = text.dataset.language;
	}
}

customElements.define("lyrics-button", LyricsButton);
