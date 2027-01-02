import { formatTime } from "../../format";
import {
	cycleRepeat,
	next,
	previous,
	restoreVolume,
	seek,
	setVolume,
	togglePlay,
	toggleShuffle,
} from "../../player";
import {
	$active,
	$nextQueue,
	$repeat,
	$shuffle,
	$status,
	$time,
	$track,
	$volume,
} from "../../store";
import { ConnectedElement } from "../connected-element";
import { pullToClose } from "./pull";
import {
	$view,
	changeView,
	closeView,
	compact,
	openWindow,
	toggleLyrics,
	toggleReleases,
} from "./view";

/** The same conditions hide the slider in Player.module.css. */
const hasVolumeSlider = !compact.matches && !window.matchMedia("(hover: none)").matches;
// Without the slider nobody could make a quiet or silent player louder.
if (hasVolumeSlider) restoreVolume();

function updateSliderFill(slider: HTMLInputElement) {
	const share = slider.valueAsNumber / (Number(slider.max) || 1);
	slider.style.setProperty("--progress", `${share * 100}%`);
}

class SitePlayer extends ConnectedElement {
	#draggedTrackId: string | undefined;

	protected connect() {
		this.#connectControls();
		this.#connectView();
	}

	#connectControls() {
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
			this.#draggedTrackId ??= $track.get()?.id;
			if (this.#draggedTrackId !== $track.get()?.id) return;
			this.find("[data-elapsed]").textContent = formatTime(progress.valueAsNumber);
			updateSliderFill(progress);
		});
		this.on(progress, "change", () => {
			// The next track may have started during the drag: the chosen position is not for it.
			const outdated =
				this.#draggedTrackId !== undefined && this.#draggedTrackId !== $track.get()?.id;
			this.#draggedTrackId = undefined;
			if (outdated) renderTime();
			else seek(progress.valueAsNumber);
		});
		// A drag that was interrupted ends without a change event.
		const forgetDrag = () => {
			this.#draggedTrackId = undefined;
		};
		forgetDrag();
		this.on(progress, "pointerdown", forgetDrag);
		this.on(progress, "pointercancel", forgetDrag);

		const renderTime = () => {
			const track = $track.get();
			if (!track) return;
			const { current, duration } = $time.get();
			this.find("[data-remaining]").textContent = `-${formatTime(duration - current)}`;
			if (this.#draggedTrackId === track.id) return;
			this.find("[data-elapsed]").textContent = formatTime(current);
			progress.max = String(duration);
			progress.value = String(current);
			updateSliderFill(progress);
			progress.setAttribute("aria-valuetext", `${formatTime(current)} of ${formatTime(duration)}`);
		};

		this.watch($track, (track) => {
			const cover = this.find<HTMLImageElement>("[data-cover]");
			cover.hidden = !track;
			if (track) cover.src = track.release.cover.src;

			this.find("[data-title]").textContent = track?.title ?? "Nothing is playing";
			this.find("[data-release]").textContent = track?.release.title ?? "";
			this.find("[data-kind]").textContent = track?.release.kind ?? "";
			this.find<HTMLButtonElement>("[data-now]").disabled = !track;
			this.find("[data-track-extras]").hidden = !track;
			this.find<HTMLButtonElement>("[data-open-lyrics]").disabled = !track?.lyricsUrl;
			progress.disabled = !track;
		});
		this.watch($status, (status) => {
			this.dataset.status = status;
			this.find("[data-message]").textContent =
				status === "error" ? "This track could not be played." : "";
		});
		this.watch($active, (active) => {
			// Only on the button: PlayIcon would take it from the bar for every button in the windows.
			toggle.toggleAttribute("data-playing", active);
			toggle.setAttribute("aria-label", active ? "Pause" : "Play");
		});
		this.watch($time, renderTime);
		this.watch($nextQueue, (following) => {
			nextButton.disabled = !following;
		});
		this.watch($volume, (value) => {
			volume.value = String(value);
			updateSliderFill(volume);
		});
		this.watch($shuffle, (shuffled) => {
			shuffle.setAttribute("aria-pressed", String(shuffled));
		});
		this.watch($repeat, (mode) => {
			repeat.dataset.repeat = mode;
			repeat.setAttribute("aria-label", `Repeat: ${mode}`);
			repeat.setAttribute("aria-pressed", String(mode !== "off"));
		});
	}

	#connectView() {
		// A page has just arrived, and the visitor wants to see it.
		$view.set({ name: "page" });

		const now = this.find("[data-now]");
		const collapse = this.find("[data-collapse]");
		const openReleases = this.find("[data-open-releases]");
		const openLyrics = this.find("[data-open-lyrics]");
		const leaveSong = () => {
			closeView();
			now.focus();
		};

		const opensSong = () => compact.matches && $view.get().name !== "song";
		/** For screen readers: the names alone do not tell what the button does. */
		const describeNow = () => {
			const track = $track.get();
			const view = $view.get();
			const action = opensSong() ? "Open the player" : "Open the release";
			this.find("[data-now-action]").textContent = track ? action : "";
			const open =
				!opensSong() && view.name === "releases" && !!track && view.only === track.release.slug;
			now.setAttribute("aria-expanded", String(open));
		};
		this.watch($track, describeNow);

		// Focus returns here when a window closes. The button that opened it will be hidden by then.
		const keepFocus = () => {
			if (compact.matches) now.focus();
		};
		const showReleases = (only?: string) => {
			keepFocus();
			toggleReleases(only);
		};
		const showLyrics = () => {
			keepFocus();
			toggleLyrics();
		};

		this.on(now, "click", () =>
			changeView(() => {
				if (opensSong()) {
					$view.set({ name: "song" });
					collapse.focus();
				} else {
					showReleases($track.get()?.release.slug);
				}
			}),
		);
		// Focus moves with the windows. Safari outlines it after a tap as well, where only keys should.
		this.on(document, "pointerdown", () => this.toggleAttribute("data-pointer", true));
		this.on(document, "keydown", () => this.toggleAttribute("data-pointer", false));

		this.on(collapse, "click", () => changeView(leaveSong));
		const sheet = this.find("[data-bar]");
		const pull = pullToClose({
			sheet,
			canPull: () => $view.get().name === "song" && sheet.scrollTop <= 0,
			close: leaveSong,
		});
		for (const handle of [collapse, this.find("[data-cover-area]")]) this.onAll(handle, pull);
		this.on(openReleases, "click", () => changeView(() => showReleases()));
		this.on(openLyrics, "click", () => changeView(showLyrics));
		this.on(compact, "change", () => {
			if ($view.get().name === "song") closeView();
			describeNow();
		});
		this.on(document, "keydown", (event) => {
			if (event.key !== "Escape" || event.defaultPrevented) return;
			// Escape closes an open list of formats first, by itself.
			if (this.querySelector(":popover-open")) return;
			const { name } = $view.get();
			if (name === "page") return;
			// Otherwise the browser would close a window at once.
			event.preventDefault();
			changeView(name === "song" ? leaveSong : closeView);
		});

		this.watch($view, (view) => {
			this.toggleAttribute("data-window", openWindow(view) !== null);
			this.toggleAttribute("data-expanded", view.name === "song");
			describeNow();
			const all = view.name === "releases" && view.only === undefined;
			openReleases.setAttribute("aria-expanded", String(all));
			openLyrics.setAttribute("aria-expanded", String(view.name === "lyrics"));
			// The page is whatever stands next to the player.
			for (const part of this.parentElement?.children ?? []) {
				if (part !== this && part instanceof HTMLElement) part.inert = view.name !== "page";
			}
		});
	}
}

customElements.define("site-player", SitePlayer);
