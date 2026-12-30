import type { Page } from "@playwright/test";

type Point = [x: number, y: number];

/** Moves a real finger: the browser may scroll or click, as on a phone. */
export async function finger(page: Page) {
	const session = await page.context().newCDPSession(page);
	const send = (type: "touchStart" | "touchMove" | "touchEnd", points: object[]) =>
		session.send("Input.dispatchTouchEvent", { type, touchPoints: points as never });
	return {
		async pull([x, y]: Point, [toX, toY]: Point, stepTime = 16) {
			await send("touchStart", [{ x, y }]);
			for (let step = 1; step <= 10; step++) {
				const part = step / 10;
				await send("touchMove", [{ x: x + (toX - x) * part, y: y + (toY - y) * part }]);
				await page.waitForTimeout(stepTime);
			}
		},
		lift: () => send("touchEnd", []),
	};
}
