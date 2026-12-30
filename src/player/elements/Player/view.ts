import { atom } from "nanostores";
import { animated } from "../motion";

/** The same width is in the CSS. */
export const compact = window.matchMedia("(width < 68.75rem)");

export type PlayerWindow =
	{ name: "releases"; only?: string } | { name: "lyrics"; from: "page" | "song" };

/** What the visitor sees. The song has a screen of its own only on phones and tablets. */
export type View = { name: "page" } | { name: "song" } | PlayerWindow;

export const $view = atom<View>({ name: "page" });

export function openWindow(view: View): PlayerWindow | null {
	return view.name === "releases" || view.name === "lyrics" ? view : null;
}

/** Closing the lyrics leads back to the song, closing anything else to the page. */
export function closeView() {
	const view = $view.get();
	const toSong = view.name === "lyrics" && view.from === "song" && compact.matches;
	$view.set({ name: toSong ? "song" : "page" });
}

export function toggleReleases(only?: string) {
	const view = $view.get();
	if (view.name === "releases" && view.only === only) closeView();
	else $view.set({ name: "releases", only });
}

export function toggleLyrics() {
	const { name } = $view.get();
	if (name === "lyrics") closeView();
	else $view.set({ name: "lyrics", from: name === "song" ? "song" : "page" });
}

export function changeView(change: () => void) {
	animated(() => {
		const before = $view.get().name;
		change();
		const after = $view.get().name;
		const way = after === "page" ? "down" : before === "page" ? "up" : "inside";
		return (after === "song") === (before === "song") ? way : `${way} song`;
	});
}
