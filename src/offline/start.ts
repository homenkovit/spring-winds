import { $releases } from "../player/catalog";
import { savesData } from "../player/data-saver";
import { renewOutdated, setOfflineStorage } from "../player/offline";
import { savePages } from "./pages";
import { hasMusic, offlineStorage, removeOutdated } from "./storage";
import { registerWorker } from "./worker";

/** Call it while the page is still loading. */
export function startOffline() {
	// Only over HTTPS and on localhost.
	if (!("serviceWorker" in navigator && "caches" in window)) return;
	const ready = setOfflineStorage(offlineStorage);
	window.addEventListener("load", async () => {
		await ready;
		// What fails is tried again on the next visit.
		await renew().catch(() => {});
	});
}

async function renew() {
	await registerWorker();
	if (!navigator.onLine || (savesData() && !(await hasMusic()))) return;
	// The older pages still lead to the older songs, so they are replaced in this order.
	if (!(await renewOutdated())) return;
	await savePages();
	await removeOutdated($releases.get());
}
