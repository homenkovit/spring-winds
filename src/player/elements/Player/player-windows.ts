import { $releases, findRelease } from "../../catalog";
import { loadLyrics } from "../../lyrics";
import { $track } from "../../store";
import { ConnectedElement } from "../connected-element";
import { releaseItem } from "../ReleaseItem/markup";
import "../ReleaseItem/release-item";
import { releaseList } from "../ReleaseList/markup";
import "../ReleaseList/release-list";
import { showLyrics } from "../show-lyrics";
import { pullToClose } from "./pull";
import { $view, changeView, closeView, compact, openWindow, type PlayerWindow } from "./view";

/**
 * The dialogs are not modal, or the bar would stop working: <site-player> turns off the page behind
 * them instead.
 */
class PlayerWindows extends ConnectedElement {
	/** Where the opened release was on the screen. Its scroll position would not do: the list comes
	 * back with its lyrics closed. */
	#placeInList: number | undefined;

	protected connect() {
		for (const name of ["releases", "lyrics"] as const) {
			const dialog = this.#dialog(name);
			const close = () => {
				if ($view.get().name === name) closeView();
			};
			const strip = this.find(`[data-window="${name}"] [data-close]`);
			this.on(strip, "click", () => changeView(close));
			const canPull = () => compact.matches && $view.get().name === name;
			this.onAll(strip, pullToClose({ sheet: dialog, canPull, close }));
			// The browser is about to close it: the Escape key or Android's back gesture. Closed here
			// it is animated. The browser may insist, then it is closed at once.
			this.on(dialog, "cancel", (event) => {
				event.preventDefault();
				changeView(close);
			});
			this.on(dialog, "close", () => {
				if (!dialog.open) close();
			});
		}

		this.on(this.find("[data-releases]"), "click", (event) => this.#openRelease(event));
		this.on(this.find("[data-back]"), "click", () => changeView(() => this.#backToList()));

		this.watch($view, (view) => this.#render(openWindow(view)));
		this.watch($track, () => {
			if ($view.get().name === "lyrics") this.#showLyrics();
		});
	}

	#dialog(name: PlayerWindow["name"]) {
		return this.find<HTMLDialogElement>(`[data-window="${name}"]`);
	}

	#openRelease(event: MouseEvent) {
		const link = (event.target as Element).closest("[data-release-link]");
		const slug = link?.closest<HTMLElement>("release-item")?.dataset.release;
		const view = $view.get();
		if (!slug || view.name !== "releases" || view.only) return;
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

		event.preventDefault();
		changeView(() => {
			this.#placeInList = link?.getBoundingClientRect().top;
			$view.set({ name: "releases", only: slug });
			this.find("[data-back]").focus();
		});
	}

	#backToList() {
		const view = $view.get();
		const slug = view.name === "releases" ? view.only : undefined;
		const place = this.#placeInList;
		$view.set({ name: "releases" });
		const from = place === undefined ? "release-item" : `release-item[data-release="${slug}"]`;
		const link = this.find(`${from} [data-release-link]`);
		link.focus({ preventScroll: true });
		if (place === undefined) return;
		this.#dialog("releases").scrollTop += link.getBoundingClientRect().top - place;
	}

	#render(open: PlayerWindow | null) {
		if (open?.name !== "releases" || !open.only) this.#placeInList = undefined;
		for (const name of ["releases", "lyrics"] as const) {
			if (open?.name !== name) this.#dialog(name).close();
		}
		if (open?.name !== "releases") this.find("[data-releases]").replaceChildren();
		if (!open) return;

		if (open.name === "releases") this.#showReleases(open.only);
		else this.#showLyrics();
		const dialog = this.#dialog(open.name);
		if (!dialog.open) dialog.show();
		dialog.scrollTop = 0;
	}

	#showReleases(only?: string) {
		const chosen = findRelease(only);
		this.find("[data-releases-header]").hidden = chosen !== undefined;
		this.find("[data-back-row]").hidden = chosen === undefined;
		const cameFromList = this.#placeInList !== undefined;
		this.find("[data-back]").toggleAttribute("data-to-list", cameFromList);
		this.find("[data-back-label]").textContent = cameFromList
			? "Back to releases"
			: "Open releases";
		const lyrics = "on demand";
		const contents = chosen
			? releaseItem(chosen, { view: "alone", lyrics, offline: true })
			: releaseList($releases.get(), lyrics);
		this.find("[data-releases]").innerHTML = String(contents);
	}

	async #showLyrics() {
		const track = $track.get();
		const text = this.find("[data-lyrics]");
		this.find("[data-lyrics-title]").textContent = track?.title ?? "";
		text.replaceChildren();
		text.removeAttribute("lang");
		if (!track?.lyricsUrl) {
			text.textContent = "There are no lyrics for this song.";
			return;
		}

		const lyrics = await loadLyrics(track.lyricsUrl);
		// The next song may have started in the meantime.
		if ($track.get()?.id !== track.id) return;
		showLyrics(text, lyrics, track.language);
	}
}

customElements.define("player-windows", PlayerWindows);
