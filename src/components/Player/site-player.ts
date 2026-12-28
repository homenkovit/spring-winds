import { ConnectedElement } from "../../player/connected-element";
import {
	cycleRepeat,
	next,
	previous,
	seek,
	setVolume,
	togglePlay,
	toggleShuffle,
} from "../../player/player";
import { $nextQueue, $repeat, $shuffle, $status, $time, $track, $volume } from "../../player/store";

function formatTime(seconds: number): string {
	const whole = Math.max(0, Math.floor(seconds));
	return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

/** The bar at the bottom. It is kept between pages with transition:persist. */
class SitePlayer extends ConnectedElement {
	#seeking = false;

	protected connect() {
		const toggle = this.find("[data-toggle]");
		const nextButton = this.find<HTMLButtonElement>("[data-next]");
		const shuffle = this.find("[data-shuffle]");
		const repeat = this.find("[data-repeat]");
		const progress = this.find<HTMLInputElement>("[data-progress]");
		const volume = this.find<HTMLInputElement>("[data-volume]");

		this.on(toggle, "click", togglePlay);
		this.on(this.find("[data-previous]"), "click", previous);
		this.on(nextButton, "click", next);
		this.on(shuffle, "click", toggleShuffle);
		this.on(repeat, "click", cycleRepeat);
		this.on(volume, "input", () => setVolume(volume.valueAsNumber));
		// Seek once, on release, so that dragging does not stutter.
		this.on(progress, "input", () => {
			this.#seeking = true;
			this.find("[data-elapsed]").textContent = formatTime(progress.valueAsNumber);
		});
		this.on(progress, "change", () => {
			this.#seeking = false;
			seek(progress.valueAsNumber);
		});

		this.watch($track, (track) => {
			const cover = this.find<HTMLImageElement>("[data-cover]");
			cover.hidden = !track;
			if (track) cover.src = track.release.cover;

			const title = this.find("[data-title]");
			title.textContent = track?.title ?? "Nothing is playing";

			const release = this.find<HTMLAnchorElement>("[data-release-link]");
			release.textContent = track?.release.title ?? "";
			release.hidden = !track;
			if (track) release.href = `/releases/${track.release.slug}/`;
			progress.disabled = !track;
		});
		this.watch($status, (status) => {
			const active = status === "playing" || status === "loading";
			this.dataset.status = status;
			this.toggleAttribute("data-playing", active);
			toggle.setAttribute("aria-label", active ? "Pause" : "Play");
			this.find("[data-message]").textContent =
				status === "error" ? "This track could not be played." : "";
		});
		this.watch($time, ({ current, duration }) => {
			this.find("[data-remaining]").textContent = `-${formatTime(duration - current)}`;
			if (this.#seeking) return;
			this.find("[data-elapsed]").textContent = formatTime(current);
			progress.max = String(duration);
			progress.value = String(current);
			progress.setAttribute("aria-valuetext", `${formatTime(current)} of ${formatTime(duration)}`);
		});
		this.watch($nextQueue, (following) => {
			nextButton.disabled = !following;
		});
		this.watch($volume, (value) => {
			volume.value = String(value);
		});
		this.watch($shuffle, (shuffled) => {
			shuffle.setAttribute("aria-pressed", String(shuffled));
		});
		this.watch($repeat, (mode) => {
			repeat.textContent = `Repeat: ${mode}`;
			repeat.setAttribute("aria-pressed", String(mode !== "off"));
		});
	}
}

customElements.define("site-player", SitePlayer);
