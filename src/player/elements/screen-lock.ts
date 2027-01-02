let wanted = false;
let lock: WakeLockSentinel | undefined;

export function keepScreenOn(on: boolean) {
	wanted = on;
	if (on) {
		request();
	} else {
		lock?.release();
		lock = undefined;
	}
}

const isHeld = () => lock !== undefined && !lock.released;

async function request() {
	if (!wanted || document.hidden || isHeld()) return;
	try {
		const granted = await navigator.wakeLock?.request("screen");
		if (!wanted || isHeld()) granted?.release();
		else lock = granted;
	} catch {
		// Refused, for example to save the battery.
	}
}

// The browser takes the lock away when the page is hidden.
document.addEventListener("visibilitychange", request);
