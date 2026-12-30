import { ConnectedElement } from "../connected-element";
import { animated } from "../motion";
import "../ReleaseItem/release-item";
import "../ShuffleButton/shuffle-button";
import { $releasesView, chooseView, type ReleasesView } from "./view";

class ReleaseList extends ConnectedElement {
	protected connect() {
		this.watch($releasesView, (view) => {
			this.dataset.view = view;
		});
	}
}

class ReleaseViewSwitch extends ConnectedElement {
	protected connect() {
		for (const button of this.querySelectorAll<HTMLElement>("[data-show]")) {
			const view = button.dataset.show as ReleasesView;
			this.on(button, "click", () =>
				animated(() => {
					chooseView(view);
					return "inside";
				}),
			);
			this.watch($releasesView, (current) => {
				button.setAttribute("aria-pressed", String(current === view));
			});
		}
	}
}

customElements.define("release-list", ReleaseList);
customElements.define("release-view-switch", ReleaseViewSwitch);
