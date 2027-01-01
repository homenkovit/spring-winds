import type { CatalogTrack } from "./catalog.ts";

let probe: HTMLAudioElement | undefined;

export function playableSource({ sources }: CatalogTrack): string {
	probe ??= document.createElement("audio");
	const known = sources.find(({ type }) => probe?.canPlayType(type));
	return (known ?? sources[sources.length - 1]).src;
}
