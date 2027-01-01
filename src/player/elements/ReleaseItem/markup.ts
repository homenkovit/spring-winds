import type { CatalogRelease, CatalogTrack } from "../../catalog";
import { formatTime, summarizeTracks } from "../../format";
import { downloadButton } from "../DownloadButton/markup";
import { html } from "../html";
import { lyricsButton, songLyrics } from "../LyricsButton/markup";
import { offlineButton } from "../OfflineButton/markup";
import { playButton } from "../PlayButton/markup";
import { playIcon } from "../PlayIcon/markup";
import { shuffleButton } from "../ShuffleButton/markup";
import styles from "./ReleaseItem.module.css";

/** The texts by the ids of tracks, or each from its own file when it is opened. */
export type Lyrics = Record<string, string> | "on demand";

export interface ReleaseItemOptions {
	/** Without it the list around decides. "alone" is shown in full, on phones with a small cover. */
	view?: "alone" | "tiles";
	/** For a cover that is on the screen from the start. */
	eager?: boolean;
	/** Its title is the heading of the page, and a single shows its lyrics at once. */
	ownPage?: boolean;
	lyrics?: Lyrics;
	/** With the button that saves it for listening without a network. */
	offline?: boolean;
	/** The id of a track: the cover plays it, and then what follows it in the release. */
	song?: string;
}

export const releaseItem = (release: CatalogRelease, options: ReleaseItemOptions) => {
	const { view, eager, ownPage, song } = options;
	return html`
	<release-item data-release="${release.slug}" ${view !== undefined && html`data-view="${view}"`}>
		<article class="${styles.item}">
			<div class="${styles.head}">
				<div class="${styles.cover}">
					<img src="${release.cover.src}" alt="" width="274" height="274" ${!eager && html`loading="lazy"`}>
					<div class="${styles.play}">
						${playButton({
							releaseSlug: release.slug,
							trackId: song,
							name: release.title,
							contents: html`<span class="${styles.disc}">${playIcon(22)}</span>`,
						})}
					</div>
				</div>
				<div class="${styles.info}">
					${
						ownPage
							? html`<h1 class="${styles.title}">${release.title}</h1>`
							: html`<h2 class="${styles.title}"><a href="${release.url}" data-release-link>${release.title}</a></h2>`
					}
					<p class="${styles.kind}">${release.kind} <span class="${styles.year}">${release.year}</span></p>
					<p class="${styles.summary}">${summarizeTracks(release.tracks)}</p>
					${release.links.length > 0 && links(release)}
					${actions(release, options)}
				</div>
			</div>
			${
				view !== "tiles" &&
				html`
					<ol class="${styles.tracks}">
						${release.tracks.map((track, index) => trackItem(release, track, index + 1, options))}
					</ol>
				`
			}
		</article>
	</release-item>
`;
};

/** In a new tab: leaving the site stops the music. */
const links = (release: CatalogRelease) => html`
	<ul class="${styles.links}">
		${release.links.map(
			({ label, href }) => html`
				<li><a class="${styles.link}" href="${href}" target="_blank" rel="noopener">${label}</a></li>
			`,
		)}
	</ul>
`;

/** A single has only its song, which the list already has in a row. */
const actions = (release: CatalogRelease, { offline }: ReleaseItemOptions) => {
	const { slug, title, artist, archives, tracks } = release;
	const save =
		offline === true && offlineButton({ releaseSlug: slug, name: title, class: styles.icon });
	if (tracks.length === 1) {
		return html`
			<div class="${styles.actions}">
				<div class="${styles.onlyTile}">${trackDownload(release, tracks[0])}</div>
				${save}
			</div>
		`;
	}
	return html`
		<div class="${styles.actions}">
			${shuffleButton({ releaseSlug: slug, label: `Shuffle ${title}`, class: styles.icon })}
			${
				archives !== undefined &&
				downloadButton({
					files: { artist, title, urls: archives, zip: true },
					class: styles.icon,
				})
			}
			${save}
		</div>
	`;
};

const trackDownload = ({ artist }: CatalogRelease, { title, downloads }: CatalogTrack) =>
	downloadButton({ files: { artist, title, urls: downloads }, class: styles.icon });

const trackItem = (
	release: CatalogRelease,
	track: CatalogTrack,
	number: number,
	{ lyrics, ownPage }: ReleaseItemOptions,
) => {
	const { lyricsUrl } = track;
	const hasLyrics = lyrics !== undefined && lyricsUrl !== undefined;
	const alwaysOpen = ownPage === true && release.tracks.length === 1;
	return html`
		<li>
			<div class="${styles.track}">
				${playButton({
					releaseSlug: release.slug,
					trackId: track.id,
					name: track.title,
					class: styles.trackButton,
					contents: html`
						<span class="${styles.number}">
							<span class="${styles.index}">${number}</span>
							<span class="${styles.trackIcon}">${playIcon(24)}</span>
						</span>
						<span class="${styles.trackTitle}">${track.title}</span>
					`,
				})}
				${hasLyrics && !alwaysOpen && lyricsButton({ name: track.title, class: styles.icon })}
				${trackDownload(release, track)}
				<span class="${styles.duration}">${formatTime(track.duration)}</span>
			</div>
			${
				hasLyrics &&
				songLyrics({
					from: lyrics === "on demand" ? { url: lyricsUrl } : { text: lyrics[track.id] },
					open: alwaysOpen,
					language: track.language,
					class: styles.lyrics,
				})
			}
		</li>
	`;
};
