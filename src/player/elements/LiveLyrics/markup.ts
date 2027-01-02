import { html } from "../html";
import styles from "./LiveLyrics.module.css";

/** Needs a parent that scrolls, and `live-lyrics.ts`. */
export const liveLyrics = () => html`
	<live-lyrics>
		<div class="${styles.text}" data-lyrics tabindex="-1"></div>
		<button class="${styles.follow}" type="button" data-follow hidden>Back to current line</button>
	</live-lyrics>
`;

/** They fill one after another until the voice comes back. */
export const pauseDots = () => html`
	<span class="${styles.dots}" aria-hidden="true"><i></i><i></i><i></i></span>
`;
