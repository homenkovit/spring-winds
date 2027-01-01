import { $unavailable } from "../../offline";
import { playRelease, togglePlay } from "../../player";
import { $active, $queue, $track } from "../../store";
import { ConnectedElement } from "../connected-element";

class PlayButton extends ConnectedElement {
	protected connect() {
		this.on(this.find("button"), "click", () => {
			if (this.#isCurrent()) togglePlay();
			else playRelease(this.dataset.release ?? "", this.dataset.track);
		});
		this.watch($active, () => this.#render());
		this.watch($queue, () => this.#render());
		this.watch($unavailable, () => this.#render());
	}

	/** A release is current only when it is the queue: its tracks also play in "Shuffle all". */
	#isCurrent() {
		return this.dataset.track
			? $track.get()?.id === this.dataset.track
			: $queue.get()?.release === this.dataset.release;
	}

	#render() {
		const current = this.#isCurrent();
		const active = current && $active.get();
		this.toggleAttribute("data-current", current);
		this.toggleAttribute("data-playing", active);
		const button = this.find<HTMLButtonElement>("button");
		button.setAttribute("aria-label", `${active ? "Pause" : "Play"} ${this.dataset.name}`);
		// What has loaded before the network was lost goes on, and can be paused.
		button.disabled = !active && $unavailable.get().has(this.dataset.release ?? "");
	}
}

customElements.define("play-button", PlayButton);
