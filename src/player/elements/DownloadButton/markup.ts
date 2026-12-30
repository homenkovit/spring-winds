import { type AudioFormat, type DownloadFiles, downloadName } from "../../format";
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
	const link = (format: AudioFormat, href?: string) => html`
		<a
			class="${styles.format}"
			data-format="${format}"
			${files !== undefined && href !== undefined && html`href="${href}" download="${downloadName(files, format)}"`}
			${!href && html`hidden`}
		>${format}</a>
	`;
	return html`
		<download-button class="${styles.button}" ${!files && html`data-follow`}>
			<button
				class="${className}"
				type="button"
				aria-label="${label}"
			>${icon("download")}</button>
			<div class="${styles.menu}" popover>
				${link("mp3", files?.mp3)}
				${link("flac", files?.flac)}
			</div>
		</download-button>
	`;
}
