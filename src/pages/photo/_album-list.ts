import { ConnectedElement } from "../../player/elements/connected-element";
import { $online } from "../../player/offline";

/** Photos are not saved on the device, so without a network the albums are shown but do not open. */
class AlbumList extends ConnectedElement {
	protected connect() {
		this.watch($online, (online) => {
			this.find("[data-offline-note]").hidden = online;
			for (const link of this.querySelectorAll<HTMLAnchorElement>("[data-href]")) {
				link.toggleAttribute("href", online);
				if (online) link.href = link.dataset.href ?? "";
				// A link without an address is not one for screen readers any more.
				link.role = online ? null : "link";
				link.ariaDisabled = online ? null : "true";
			}
		});
	}
}

customElements.define("album-list", AlbumList);
