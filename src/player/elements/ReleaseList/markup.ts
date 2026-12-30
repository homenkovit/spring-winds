import type { CatalogRelease } from "../../catalog";
import { html } from "../html";
import { icon } from "../Icon/markup";
import "../motion.css";
import { releaseItem } from "../ReleaseItem/markup";
import styles from "./ReleaseList.module.css";
import type { ReleasesView } from "./view";

export const releaseList = (releases: CatalogRelease[]) => html`
	<release-list class="${styles.list}" data-view="list">
		${releases.map((release) => releaseItem(release))}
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
		<span class="${styles.mark}">${icon(view)}</span>
	</button>
`;

export const releaseViewSwitch = () => html`
	<release-view-switch class="${styles.switch}" role="group" aria-label="View">
		${button("list", "List")}
		${button("tiles", "Tiles")}
	</release-view-switch>
`;
