import { AUDIO_FORMATS, type AudioFormat, type DownloadFiles, downloadName } from "../../format";
import { html } from "../html";
import { icon } from "../Icon/markup";
import styles from "./DownloadButton.module.css";

export interface DownloadButtonOptions {
	/** Without them the button downloads the current song. */
	files?: DownloadFiles;
	class?: string;
}

export function downloadButton({ files, class: className = "" }: DownloadButtonOptions) {
	const label = `Download ${files?.zip ? "release " : ""}${files?.title ?? "this track"}`;
	const link = (format: AudioFormat) => html`
		<a
			class="${styles.format}"
			data-format="${format}"
			${files ? html`href="${files.urls[format]}" download="${downloadName(files, format)}"` : html`hidden`}
		>${format}</a>
	`;
	return html`
		<download-button class="${styles.button}" ${!files && html`data-follow`}>
			<button
				class="${className}"
				type="button"
				aria-label="${label}"
				title="Download as MP3, FLAC or WAV"
			>${icon("download")}</button>
			<div class="${styles.menu}" popover>
				${AUDIO_FORMATS.map(link)}
			</div>
		</download-button>
	`;
}
