import { expect, type Page } from "@playwright/test";

declare global {
	interface Window {
		probe: { audio: HTMLAudioElement; events: string[] };
	}
}

/** The player keeps its audio element out of the page, so catch it when it is created. */
export const catchAudio = (page: Page) =>
	page.addInitScript(() => {
		window.Audio = new Proxy(window.Audio, {
			construct(Native, args) {
				const audio = new Native(...args);
				const events: string[] = [];
				for (const type of ["pause", "emptied", "waiting", "seeking"]) {
					audio.addEventListener(type, () => events.push(type));
				}
				window.probe = { audio, events };
				return audio;
			},
		});
	});

export const playhead = (page: Page) => page.evaluate(() => window.probe.audio.currentTime);
export const src = (page: Page) => page.evaluate(() => new URL(window.probe.audio.src).pathname);

export const jumpTo = (page: Page, seconds: number) =>
	page.evaluate((seconds) => {
		window.probe.audio.currentTime = seconds;
	}, seconds);

export async function waitForSound(page: Page) {
	await expect.poll(() => playhead(page)).toBeGreaterThan(0.3);
}
