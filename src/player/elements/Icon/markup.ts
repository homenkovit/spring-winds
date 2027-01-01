import { html } from "../html";
import iconsUrl from "./icons.svg?url&no-inline";

type IconName =
	| "play"
	| "pause"
	| "next"
	| "previous"
	| "shuffle"
	| "repeat"
	| "repeat-one"
	| "list"
	| "tiles"
	| "lyrics"
	| "download"
	| "save-offline"
	| "saved-offline"
	| "offline-failed"
	| "volume"
	| "expand"
	| "collapse"
	| "arrow-left"
	| "chevron-down";

export const icon = (name: IconName, { size = 24, class: className = "" } = {}) => html`
	<svg class="${className}" width="${size}" height="${size}" aria-hidden="true">
		<use href="${iconsUrl}#${name}"></use>
	</svg>
`;
