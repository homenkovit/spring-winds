import { html, type Markup } from "../html";

export interface ShuffleButtonOptions {
	releaseSlug?: string;
	label: string;
	class?: string;
	icon?: Markup;
}

export const shuffleButton = ({
	releaseSlug,
	label,
	class: className = "",
	icon,
}: ShuffleButtonOptions) => html`
	<shuffle-button ${releaseSlug !== undefined && html`data-release="${releaseSlug}"`}>
		<button class="${className}" type="button" ${icon !== undefined && html`aria-label="${label}"`}>
			${icon ?? label}
		</button>
	</shuffle-button>
`;
