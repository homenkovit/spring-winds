import { html } from "../html";
import { icon } from "../Icon/markup";
import styles from "./OfflineButton.module.css";

interface OfflineButtonOptions {
	releaseSlug: string;
	name: string;
	class: string;
}

export const offlineButton = ({
	releaseSlug,
	name,
	class: className,
}: OfflineButtonOptions) => html`
	<offline-button
		class="${styles.button}"
		data-release="${releaseSlug}"
		data-name="${name}"
		data-state="none"
	>
		<button class="${className}" type="button">
			${icon("save-offline", { class: styles.save })}
			${icon("offline-failed", { class: styles.failed })}
			<span class="${styles.progress}"></span>
			${icon("saved-offline", { class: styles.saved })}
		</button>
		<div class="${styles.note}" popover>
			<p class="${styles.text}" role="status"></p>
			<button class="${styles.anyway}" type="button" hidden>Save here anyway</button>
		</div>
	</offline-button>
`;
