import { animated } from "../motion";
import { pullDown } from "../pull";
import { changeView } from "./view";

interface Pull {
	sheet: HTMLElement;
	canPull: () => boolean;
	close: () => void;
}

const released = { pulled: true };

export function pullToClose({ sheet, canPull, close }: Pull) {
	return pullDown({
		sheet,
		canPull,
		close: (letGo) =>
			changeView(() => {
				// It may have been closed in another way in the meantime.
				if (canPull()) close();
				letGo();
			}, released),
		comeBack: (letGo) =>
			animated(() => {
				letGo();
				return "up";
			}, released),
	});
}
