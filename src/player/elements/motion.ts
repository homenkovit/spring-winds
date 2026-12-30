// How it moves is in motion.css. The markup of a block that uses this imports it.

type Way = "up" | "down" | "inside";

/** With "song" the bar grows into the song's screen or shrinks back. */
export type Motion = Way | `${Way} song`;

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

let latest: ViewTransition | undefined;

/** The change runs a moment later, after the browser has remembered how everything looks. */
export function animated(change: () => Motion) {
	if (!document.startViewTransition || reduced.matches) {
		change();
		return;
	}
	const { dataset } = document.documentElement;
	// Only now do the player's parts get their names, so transitions between pages do not see them.
	dataset.playerMotion = "start";
	const transition = document.startViewTransition(() => {
		dataset.playerMotion = change();
	});
	latest = transition;
	// Another transition has begun or the tab is hidden: the change is done, it only did not move.
	transition.ready.catch(() => {});
	transition.finished.finally(() => {
		if (latest === transition) delete dataset.playerMotion;
	});
}
