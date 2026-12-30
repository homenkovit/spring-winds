import type { Track } from "../../catalog";
import { type AudioFormat, downloadName } from "../../format";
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
			this.#setLink("mp3", track, track?.src);
			this.#setLink("flac", track, track?.flac);
		});
	}

	#setLink(format: AudioFormat, track?: Track, href?: string) {
		const link = this.find<HTMLAnchorElement>(`[data-format="${format}"]`);
		link.hidden = !href;
		if (!track || !href) return;
		link.href = href;
		link.download = downloadName({ artist: track.release.artist, title: track.title }, format);
	}
}

customElements.define("download-button", DownloadButton);
