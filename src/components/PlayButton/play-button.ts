import { ConnectedElement } from "../../player/connected-element";
import { playRelease, togglePlay } from "../../player/player";
import { $queue, $status, $track } from "../../player/store";

/** Plays a release, or one of its tracks when data-track is set. */
class PlayButton extends ConnectedElement {
	protected connect() {
		this.on(this.find("button"), "click", () => {
			if (this.#isCurrent()) togglePlay();
			else playRelease(this.dataset.release ?? "", this.dataset.track);
		});
		this.watch($status, () => this.#render());
		this.watch($queue, () => this.#render());
	}

	/** A release is current only when it is the queue: its tracks also play in "Shuffle all". */
	#isCurrent() {
		return this.dataset.track
			? $track.get()?.id === this.dataset.track
			: $queue.get()?.release === this.dataset.release;
	}

	#render() {
		const current = this.#isCurrent();
		const active = current && ["playing", "loading"].includes($status.get());
		this.toggleAttribute("data-current", current);
		this.toggleAttribute("data-playing", active);
		this.find("button").setAttribute(
			"aria-label",
			`${active ? "Pause" : "Play"} ${this.dataset.name}`,
		);
	}
}

customElements.define("play-button", PlayButton);
