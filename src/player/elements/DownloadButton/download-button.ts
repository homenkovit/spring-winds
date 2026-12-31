import type { Track } from "../../catalog";
import { AUDIO_FORMATS, downloadName } from "../../format";
import { $track } from "../../store";
import { ConnectedElement } from "../connected-element";

class DownloadButton extends ConnectedElement {
	protected connect() {
		const button = this.find<HTMLButtonElement>("button");
		const menu = this.find("[popover]");
		// The same as the popovertarget attribute, without an id for every track.
		button.popoverTargetElement = menu;
		this.on(menu, "click", () => menu.hidePopover());

		if (this.dataset.follow === undefined) return;
		this.watch($track, (track) => {
			button.setAttribute("aria-label", `Download ${track?.title ?? "this track"}`);
			this.#setLinks(track);
		});
	}

	#setLinks(track?: Track) {
		for (const format of AUDIO_FORMATS) {
			const link = this.find<HTMLAnchorElement>(`[data-format="${format}"]`);
			link.hidden = !track;
			if (!track) continue;
			link.href = track.downloads[format];
			link.download = downloadName({ artist: track.release.artist, title: track.title }, format);
		}
	}
}

customElements.define("download-button", DownloadButton);
