import {
	$offlineCopies,
	$online,
	hintBeforeSaving,
	offlineCopy,
	toggleOffline,
} from "../../offline";
import { ConnectedElement } from "../connected-element";

const FAILED = "It could not be saved. Check the connection and the free space, then try again.";

const NOTE = "[popover]";
const ANYWAY = `${NOTE} button`;

class OfflineButton extends ConnectedElement {
	protected connect() {
		this.on(this.find("button"), "click", () => this.#press());
		this.on(this.find(ANYWAY), "click", () => {
			this.find(NOTE).hidePopover();
			this.#toggle();
		});
		this.watch($offlineCopies, () => this.#render());
		this.watch($online, () => this.#render());
	}

	get #slug() {
		return this.dataset.release ?? "";
	}

	#press() {
		const hint = hintBeforeSaving();
		if (hint) this.#tell(hint, { asks: true });
		else this.#toggle();
	}

	async #toggle() {
		await toggleOffline(this.#slug);
		if (offlineCopy(this.#slug).state === "failed" && this.isConnected) this.#tell(FAILED);
	}

	#tell(text: string, { asks = false } = {}) {
		this.find(ANYWAY).hidden = !asks;
		this.find(`${NOTE} p`).textContent = text;
		this.find(NOTE).showPopover();
	}

	#render() {
		const copy = offlineCopy(this.#slug);
		const button = this.find<HTMLButtonElement>("button");
		this.hidden = !$offlineCopies.get();
		this.dataset.state = copy.state;
		this.style.setProperty("--progress", String(copy.state === "saving" ? copy.progress : 0));
		button.disabled = !$online.get() && copy.state !== "saved";

		const { name } = this.dataset;
		const label = {
			none: `Save ${name} to listen offline`,
			failed: `${name} could not be saved, try again`,
			saving: `Stop saving ${name}`,
			saved: `Remove ${name} from offline`,
		}[copy.state];
		button.setAttribute("aria-label", label);
		button.title = label;
	}
}

customElements.define("offline-button", OfflineButton);
