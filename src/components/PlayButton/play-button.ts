import { ConnectedElement } from "../../player/connected-element";
import { playRelease, togglePlay } from "../../player/player";
import { $status, $track } from "../../player/store";

/** Plays a release, or one of its tracks when data-track is set. */
class PlayButton extends ConnectedElement {
	protected connect() {
		this.on(this.find("button"), "click", () => {
			if (this.#isCurrent()) togglePlay();
			else playRelease(this.dataset.release ?? "", this.dataset.track);
		});
		this.watch($status, () => this.#render());
		this.watch($track, () => this.#render());
	}

	#isCurrent() {
		const track = $track.get();
		return this.dataset.track
			? track?.id === this.dataset.track
			: track !== undefined && track.release.slug === this.dataset.release;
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
