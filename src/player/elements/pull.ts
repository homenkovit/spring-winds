/** Safari starts to scroll soon after this distance. */
const undecidedPixels = 6;
const quickPixelsPerMs = 0.5;

interface Pull {
	sheet: HTMLElement;
	canPull: () => boolean;
	/** The sheet stays where the finger left it until `letGo` is called, so that a transition can
	 * start from there. */
	close: (letGo: () => void) => void;
	comeBack: (letGo: () => void) => void;
}

/**
 * These are touch events and not pointer events, because only they can stop a scroll that has not
 * started yet: Safari has no `touch-action` for one direction.
 */
export function pullDown({ sheet, canPull, close, comeBack }: Pull) {
	let state: "idle" | "undecided" | "pulling" | "settling" = "idle";
	let start = { x: 0, y: 0 };
	let last = { y: 0, time: 0 };
	let speed = 0;

	const putBack = () => {
		sheet.style.translate = "";
		sheet.removeAttribute("data-pulled");
	};
	// The page may have changed during a pull: the player stays, but its old listeners are gone.
	putBack();

	const distance = () => Math.max(0, last.y - start.y);

	const settle = (closing: boolean) => {
		state = "settling";
		const letGo = () => {
			putBack();
			state = "idle";
		};
		if (closing) close(letGo);
		else comeBack(letGo);
	};

	const stop = () => {
		if (state === "pulling") settle(false);
		else if (state === "undecided") state = "idle";
	};

	return {
		touchstart(event: TouchEvent) {
			const [touch] = event.touches;
			// A second finger means a pinch.
			if (event.touches.length > 1) stop();
			else if (state === "idle" && touch && canPull()) {
				state = "undecided";
				start = { x: touch.clientX, y: touch.clientY };
			}
		},
		touchmove(event: TouchEvent) {
			const [touch] = event.touches;
			if (!touch) return;
			if (state === "undecided") {
				const x = Math.abs(touch.clientX - start.x);
				const y = touch.clientY - start.y;
				if (Math.max(x, Math.abs(y)) < undecidedPixels) return;
				const downwards = y > x;
				if (!downwards || !event.cancelable) {
					state = "idle";
					return;
				}
				state = "pulling";
				start.y = touch.clientY;
				last = { y: touch.clientY, time: event.timeStamp };
				speed = 0;
				sheet.setAttribute("data-pulled", "");
			}
			if (state !== "pulling") return;
			// No scroll, and no click at the end.
			event.preventDefault();
			const time = event.timeStamp - last.time;
			if (time > 0) speed = (touch.clientY - last.y) / time;
			last = { y: touch.clientY, time: event.timeStamp };
			sheet.style.translate = `0 ${distance()}px`;
		},
		touchend(event: TouchEvent) {
			if (state === "undecided") state = "idle";
			if (state !== "pulling") return;
			// A finger that stopped before it was lifted does not throw the sheet.
			const thrown = event.timeStamp - last.time < 100 ? speed : 0;
			const far = distance() > sheet.offsetHeight / 4;
			settle(thrown > quickPixelsPerMs || (far && thrown > -quickPixelsPerMs));
		},
		touchcancel: stop,
	};
}
