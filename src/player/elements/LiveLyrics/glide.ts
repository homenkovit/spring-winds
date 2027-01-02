const DURATION_MS = 350;

const eased = (part: number) => (1 - Math.cos(Math.PI * part)) / 2;

/**
 * Softer than the browser's smooth scroll, whose speed cannot be set. The target is asked for in
 * each frame, because lines above it may change their height on the way.
 */
export function glide(from: number, target: () => number, scrollTo: (top: number) => void) {
	const distance = target() - from;
	let start: number | undefined;
	const glide = { active: true, stop };
	let frame = requestAnimationFrame(function move(now) {
		start ??= now;
		const part = Math.min((now - start) / DURATION_MS, 1);
		scrollTo(target() - distance * (1 - eased(part)));
		if (part < 1) frame = requestAnimationFrame(move);
		else glide.active = false;
	});
	function stop() {
		cancelAnimationFrame(frame);
		glide.active = false;
	}
	return glide;
}
