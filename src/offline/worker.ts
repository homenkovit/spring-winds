export async function registerWorker() {
	// The development server has no list of files, so there is nothing to answer from.
	if (!import.meta.env.DEV) await navigator.serviceWorker.register("/service-worker.js");
}
