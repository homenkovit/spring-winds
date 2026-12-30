import { html } from "../html";
import { icon } from "../Icon/markup";

interface ShuffleButtonOptions {
	releaseSlug?: string;
	label: string;
	class: string;
}

export const shuffleButton = ({
	releaseSlug,
	label,
	class: className,
}: ShuffleButtonOptions) => html`
	<shuffle-button ${releaseSlug !== undefined && html`data-release="${releaseSlug}"`}>
		<button class="${className}" type="button" aria-label="${label}">${icon("shuffle")}</button>
	</shuffle-button>
`;
