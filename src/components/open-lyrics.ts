/**
 * The router fetches a page anew on "back" and scrolls to the old position. With the lyrics closed
 * again that would be another place on the page, so they are opened first.
 */
const opened = new Map<string, number[]>();

const texts = (page: Document) => [
	...page.querySelectorAll<HTMLElement>("main [data-song-lyrics]"),
];

document.addEventListener("astro:before-swap", ({ from, to, navigationType, newDocument }) => {
	const open = texts(document).flatMap((text, index) => (text.hidden === false ? [index] : []));
	opened.set(from.pathname, open);
	if (navigationType !== "traverse") return;
	const newTexts = texts(newDocument);
	for (const index of opened.get(to.pathname) ?? []) newTexts[index]?.removeAttribute("hidden");
});
