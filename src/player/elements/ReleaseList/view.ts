import { atom } from "nanostores";

export type ReleasesView = "list" | "tiles";

const KEY = "releases-view";

/** The same width is in ReleaseItem's CSS. */
const phone = window.matchMedia("(width < 37.5rem)");

const usual = (): ReleasesView => (phone.matches ? "tiles" : "list");

let chosen = readChosen();

export const $releasesView = atom<ReleasesView>(chosen ?? usual());

phone.addEventListener("change", () => {
	if (!chosen) $releasesView.set(usual());
});

export function chooseView(view: ReleasesView) {
	chosen = view;
	$releasesView.set(view);
	try {
		localStorage.setItem(KEY, view);
	} catch {
		// Storage is full or forbidden. The choice lasts until a reload.
	}
}

function readChosen(): ReleasesView | undefined {
	try {
		const saved = localStorage.getItem(KEY);
		if (saved === "list" || saved === "tiles") return saved;
	} catch {
		// Storage is forbidden.
	}
}
