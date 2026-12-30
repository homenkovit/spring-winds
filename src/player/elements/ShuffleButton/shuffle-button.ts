import { shuffleAll, shuffleRelease } from "../../player";
import { ConnectedElement } from "../connected-element";

class ShuffleButton extends ConnectedElement {
	protected connect() {
		this.on(this.find("button"), "click", () => {
			if (this.dataset.release) shuffleRelease(this.dataset.release);
			else shuffleAll();
		});
	}
}

customElements.define("shuffle-button", ShuffleButton);
