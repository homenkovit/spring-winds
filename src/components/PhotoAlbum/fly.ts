// How it moves is in PhotoAlbum.module.css.

export const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let latest: ViewTransition | undefined;
let named: HTMLElement | undefined;

/** Two elements with one name would cancel the transition. */
function giveName(element?: HTMLElement) {
	if (named) named.style.viewTransitionName = "";
	named = element;
	if (named) named.style.viewTransitionName = "photo";
}

interface Flight {
	from: HTMLElement;
	to: HTMLElement;
	motion: "open" | "close" | "close pulled";
	animate: boolean;
	change: () => void;
}

export function fly({ from, to, motion, animate, change }: Flight) {
	if (!animate || !document.startViewTransition || reducedMotion.matches) {
		change();
		return;
	}
	const { dataset } = document.documentElement;
	dataset.photoMotion = motion;
	giveName(from);
	const transition = document.startViewTransition(() => {
		change();
		giveName(to);
	});
	latest = transition;
	// Another transition has begun or the tab is hidden: the change is done, it only did not move.
	transition.ready.catch(() => {});
	transition.finished.finally(() => {
		if (latest !== transition) return;
		delete dataset.photoMotion;
		giveName();
	});
}
