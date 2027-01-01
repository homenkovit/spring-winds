import { ConnectedElement } from "../player/elements/connected-element";

const STATUS_STAYS = 4000;

class CopyAddress extends ConnectedElement {
	#timer = 0;

	protected connect() {
		this.on(this.find("button"), "click", () => this.#copy());
	}

	async #copy() {
		const address = this.find("[data-address]");
		try {
			await navigator.clipboard.writeText(address.textContent);
			this.#report("Copied");
		} catch {
			getSelection()?.selectAllChildren(address);
			this.#report("Could not copy. The address is selected, copy it yourself.");
		}
	}

	#report(message: string) {
		const status = this.find("[role=status]");
		clearTimeout(this.#timer);
		status.textContent = message;
		this.#timer = window.setTimeout(() => {
			status.textContent = "";
		}, STATUS_STAYS);
	}
}

customElements.define("copy-address", CopyAddress);
