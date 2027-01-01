import { $unavailable } from "../../offline";
import { ConnectedElement } from "../connected-element";
import "../DownloadButton/download-button";
import "../LyricsButton/lyrics-button";
import "../OfflineButton/offline-button";
import "../PlayButton/play-button";
import "../ShuffleButton/shuffle-button";

class ReleaseItem extends ConnectedElement {
	protected connect() {
		this.watch($unavailable, (unavailable) => {
			this.toggleAttribute("data-unavailable", unavailable.has(this.dataset.release ?? ""));
		});
	}
}

customElements.define("release-item", ReleaseItem);
