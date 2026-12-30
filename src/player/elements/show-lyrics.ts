import { LYRICS_FAILED } from "../lyrics";

/** `lang` is for the lyrics alone: a Russian voice must not read the message in English. */
export function showLyrics(element: HTMLElement, lyrics: string | undefined, language?: string) {
	element.textContent = lyrics ?? LYRICS_FAILED;
	if (lyrics !== undefined && language) element.lang = language;
	else element.removeAttribute("lang");
}
