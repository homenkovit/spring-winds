import { html, type Markup } from "../html";
import styles from "./PlayButton.module.css";

interface PlayButtonOptions {
	releaseSlug: string;
	name: string;
	trackId?: string;
	class?: string;
	contents: Markup;
}

export const playButton = ({
	releaseSlug,
	name,
	trackId,
	class: className = styles.round,
	contents,
}: PlayButtonOptions) => html`
	<play-button
		data-release="${releaseSlug}"
		data-name="${name}"
		${trackId !== undefined && html`data-track="${trackId}"`}
	>
		<button class="${className}" type="button" aria-label="Play ${name}">${contents}</button>
	</play-button>
`;
