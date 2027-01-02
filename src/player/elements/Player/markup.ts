import { downloadButton } from "../DownloadButton/markup";
import { html } from "../html";
import { icon } from "../Icon/markup";
import "../motion.css";
import { liveLyrics } from "../LiveLyrics/markup";
import { playIcon } from "../PlayIcon/markup";
import { releaseListHeader } from "../ReleaseList/markup";
import styles from "./Player.module.css";
import windowStyles from "./PlayerWindows.module.css";

export const playerClass = styles.player;

const closeButton = () => html`
	<button class="${windowStyles.close}" type="button" data-close aria-label="Close">
		${icon("collapse", { size: 36, class: windowStyles.collapseIcon })}
		${icon("chevron-down", { size: 32, class: windowStyles.chevronIcon })}
	</button>
`;

export const playerContents = () => html`
	<div class="${styles.bar}" data-bar>
		<button class="${styles.collapse}" type="button" data-collapse aria-label="Back to the page">
			${icon("chevron-down", { size: 32 })}
		</button>
		<div class="${styles.now}">
			<button class="${styles.open}" type="button" data-now disabled>
				<span class="${styles.cover}" data-cover-area>
					<img data-cover src="data:," alt="" width="124" height="124" hidden>
				</span>
				<span class="${styles.names}">
					<span class="${styles.release}">
						<span data-release></span> <span class="${styles.kind}" data-kind></span>
					</span>
					<span class="${styles.track}" data-title>Nothing is playing</span>
					<span class="${styles.visuallyHidden}" data-now-action></span>
				</span>
			</button>
			<button class="${styles.releases}" type="button" data-open-releases aria-expanded="false">
				${icon("expand", { size: 20 })}
				<span class="${styles.releasesLabel}">Open releases</span>
			</button>
		</div>
		<div class="${styles.buttons}">
			<button
				class="${styles.mode} ${styles.secondary}"
				type="button"
				data-shuffle
				aria-label="Shuffle"
				aria-pressed="false"
			>
				${icon("shuffle")}
			</button>
			<button
				class="${styles.icon} ${styles.secondary}"
				type="button"
				data-previous
				aria-label="Previous"
			>
				${icon("previous")}
			</button>
			<button class="${styles.toggle}" type="button" data-toggle aria-label="Play">
				${playIcon(22)}
			</button>
			<button
				class="${styles.icon} ${styles.secondary}"
				type="button"
				data-next
				aria-label="Next"
				disabled
			>
				${icon("next")}
			</button>
			<button
				class="${styles.mode} ${styles.secondary}"
				type="button"
				data-repeat
				aria-label="Repeat: off"
				aria-pressed="false"
			>
				${icon("repeat", { class: styles.repeatAll })}
				${icon("repeat-one", { class: styles.repeatOne })}
			</button>
		</div>
		<div class="${styles.progress}">
			<span class="${styles.elapsed}" data-elapsed>--:--</span>
			<input
				class="${styles.slider}"
				data-progress
				type="range"
				min="0"
				max="0"
				step="any"
				value="0"
				aria-label="Position"
				disabled
			>
			<span class="${styles.remaining}" data-remaining>--:--</span>
		</div>
		<div class="${styles.extras}">
			<div class="${styles.trackExtras}" data-track-extras hidden>
				<button
					class="${styles.icon}"
					type="button"
					data-open-lyrics
					aria-label="Lyrics"
					aria-expanded="false"
				>
					${icon("lyrics")}
				</button>
				${downloadButton({ class: styles.icon })}
			</div>
			<div class="${styles.volume}">
				${icon("volume")}
				<input
					class="${styles.slider}"
					data-volume
					type="range"
					min="0"
					max="1"
					step="any"
					value="1"
					aria-label="Volume"
				>
			</div>
		</div>
		<div class="${styles.message}" data-message role="status"></div>
	</div>
	<div class="${styles.edge}" data-edge></div>
	<player-windows>
		<dialog
			class="${windowStyles.window}"
			data-window="releases"
			aria-label="Releases"
			closedby="closerequest"
		>
			${closeButton()}
			<div class="${windowStyles.contents}" data-contents tabindex="-1">
				<div class="${windowStyles.header}" data-releases-header>${releaseListHeader()}</div>
				<div class="${windowStyles.backRow}" data-back-row hidden>
					<button class="${windowStyles.back}" type="button" data-back>
						${icon("arrow-left", { size: 20 })}
						${icon("expand", { size: 20 })}
						<span data-back-label></span>
					</button>
				</div>
				<div class="${windowStyles.releases}" data-releases></div>
			</div>
		</dialog>
		<dialog
			class="${windowStyles.window}"
			data-window="lyrics"
			aria-label="Lyrics"
			closedby="closerequest"
		>
			${closeButton()}
			<div class="${windowStyles.contents} ${windowStyles.lyrics}" data-contents tabindex="-1">
				<h1 class="${styles.visuallyHidden}" data-lyrics-title>Lyrics</h1>
				${liveLyrics()}
			</div>
		</dialog>
	</player-windows>
`;
