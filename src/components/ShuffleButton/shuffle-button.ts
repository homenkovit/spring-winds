import { ConnectedElement } from "../../player/connected-element";
import { shuffleAll, shuffleRelease } from "../../player/player";

/** Shuffles one release, or all the music when data-release is not set. */
class ShuffleButton extends ConnectedElement {
	protected connect() {
		this.on(this.find("button"), "click", () => {
			if (this.dataset.release) shuffleRelease(this.dataset.release);
			else shuffleAll();
		});
	}
}

customElements.define("shuffle-button", ShuffleButton);
