import { html, type Markup } from "../html";
import { playIcon } from "../PlayIcon/markup";
import styles from "./PlayButton.module.css";

export interface PlayButtonOptions {
	releaseSlug: string;
	name: string;
	trackId?: string;
	class?: string;
	contents?: Markup;
}

export const playButton = ({
	releaseSlug,
	name,
	trackId,
	class: className = styles.round,
	contents = playIcon(22),
}: PlayButtonOptions) => html`
	<play-button
		data-release="${releaseSlug}"
		data-name="${name}"
		${trackId !== undefined && html`data-track="${trackId}"`}
	>
		<button class="${className}" type="button" aria-label="Play ${name}">${contents}</button>
	</play-button>
`;
