import type { CatalogRelease, CatalogTrack } from "../../catalog";
import { formatTime, summarizeTracks } from "../../format";
import { downloadButton } from "../DownloadButton/markup";
import { html } from "../html";
import { icon } from "../Icon/markup";
import { playButton } from "../PlayButton/markup";
import { playIcon } from "../PlayIcon/markup";
import { shuffleButton } from "../ShuffleButton/markup";
import styles from "./ReleaseItem.module.css";

/** Alone, it is always shown in full, on phones with a small cover. */
export const releaseItem = (release: CatalogRelease, { alone = false } = {}) => html`
	<release-item data-release="${release.slug}" ${alone && html`data-view="alone"`}>
		<article class="${styles.item}">
			<div class="${styles.head}">
				<div class="${styles.cover}">
					<img src="${release.cover.src}" alt="" width="274" height="274" loading="lazy">
					<div class="${styles.play}">
						${playButton({
							releaseSlug: release.slug,
							name: release.title,
							contents: html`<span class="${styles.disc}">${playIcon(22)}</span>`,
						})}
					</div>
				</div>
				<div class="${styles.info}">
					<h2 class="${styles.title}"><a href="${release.url}" data-release-link>${release.title}</a></h2>
					<p class="${styles.kind}">${release.kind} <span class="${styles.year}">${release.year}</span></p>
					<p class="${styles.summary}">${summarizeTracks(release.tracks)}</p>
					${release.links.length > 0 && links(release)}
					${actions(release)}
				</div>
			</div>
			<ol class="${styles.tracks}">
				${release.tracks.map((track, index) => trackRow(release, track, index + 1))}
			</ol>
		</article>
	</release-item>
`;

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
const actions = (release: CatalogRelease) => {
	const { slug, title, artist, archives, tracks } = release;
	if (tracks.length === 1) {
		return html`
			<div class="${styles.actions} ${styles.onlyTile}">${trackDownload(release, tracks[0])}</div>
		`;
	}
	return html`
		<div class="${styles.actions}">
			${shuffleButton({
				releaseSlug: slug,
				label: `Shuffle ${title}`,
				class: styles.icon,
				icon: icon("shuffle"),
			})}
			${
				archives !== undefined &&
				downloadButton({
					files: { artist, title, ...archives, zip: true },
					class: styles.icon,
				})
			}
		</div>
	`;
};

const trackDownload = ({ artist }: CatalogRelease, { title, src, flac }: CatalogTrack) =>
	downloadButton({ files: { artist, title, mp3: src, flac }, class: styles.icon });

const trackRow = (release: CatalogRelease, track: CatalogTrack, number: number) => html`
	<li class="${styles.track}">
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
		${trackDownload(release, track)}
		<span class="${styles.duration}">${formatTime(track.duration)}</span>
	</li>
`;
