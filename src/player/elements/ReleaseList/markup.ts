import type { CatalogRelease } from "../../catalog";
import { html } from "../html";
import { icon } from "../Icon/markup";
import "../motion.css";
import { type Lyrics, releaseItem } from "../ReleaseItem/markup";
import { shuffleButton } from "../ShuffleButton/markup";
import styles from "./ReleaseList.module.css";
import type { ReleasesView } from "./view";

export const releaseList = (releases: CatalogRelease[], lyrics: Lyrics) => html`
	<release-list class="${styles.list}" data-view="list">
		${releases.map((release, index) => releaseItem(release, { eager: index === 0, lyrics, offline: true }))}
	</release-list>
`;

const button = (view: ReleasesView, label: string) => html`
	<button
		class="${styles.option}"
		type="button"
		data-show="${view}"
		aria-label="${label}"
		aria-pressed="${String(view === "list")}"
	>
		${icon(view)}
	</button>
`;

const releaseViewSwitch = () => html`
	<release-view-switch class="${styles.switch}" role="group" aria-label="View">
		${button("list", "List")}
		${button("tiles", "Tiles")}
	</release-view-switch>
`;

export const releaseListHeader = () => html`
	<div class="${styles.header}">
		<h1>Releases</h1>
		${shuffleButton({ label: "Shuffle all", class: styles.shuffle })}
		${releaseViewSwitch()}
	</div>
`;
