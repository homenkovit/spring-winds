import { $availableReleases, $unavailable } from "../../offline";
import { shuffleAll, shuffleRelease } from "../../player";
import { ConnectedElement } from "../connected-element";

class ShuffleButton extends ConnectedElement {
	protected connect() {
		const button = this.find<HTMLButtonElement>("button");
		const { release } = this.dataset;
		this.on(button, "click", () => {
			if (release) shuffleRelease(release);
			else shuffleAll();
		});
		if (release) {
			this.watch($unavailable, (unavailable) => {
				button.disabled = unavailable.has(release);
			});
		} else {
			this.watch($availableReleases, (releases) => {
				button.disabled = releases.length === 0;
			});
		}
	}
}

customElements.define("shuffle-button", ShuffleButton);
