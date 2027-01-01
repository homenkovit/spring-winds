// Runs apart from the pages, so it cannot share code with them. storage.ts and pages.ts fill what it
// answers from, and pages.ts sends this header.
const PAST_THE_COPY = "X-Past-The-Copy";
/** The player asks for a saved song with this ending, from storage.ts. */
const SAVED = "#saved";

const NO_NETWORK_PAGE = "/offline/";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
	const { request } = event;
	if (request.method !== "GET" || request.headers.has(PAST_THE_COPY)) return;
	if (request.destination === "audio") {
		if (request.url.endsWith(SAVED)) event.respondWith(music(request));
	} else if (new URL(request.url).origin === location.origin) {
		event.respondWith(page(request));
	}
});

async function music(request) {
	const saved = await copyOf(request.url);
	return saved ? part(saved, request.headers.get("Range")) : fetch(request);
}

/** The network first, or visitors would see old pages after an update of the site. */
async function page(request) {
	try {
		return await fetch(request);
	} catch (error) {
		const { pathname } = new URL(request.url);
		const saved =
			(await copyOf(pathname)) ??
			(await otherSizeOf(pathname)) ??
			(pathname.endsWith("/") && (await copyOf(NO_NETWORK_PAGE)));
		if (saved) return saved;
		throw error;
	}
}

const copyOf = (url) => caches.match(url, { ignoreVary: true });

/** Of each picture only one size is saved. Names differ after the last "_": name.HASH_SIZE.webp. */
async function otherSizeOf(path) {
	const [, picture] = path.match(/^(\/_astro\/.+_)[^_]+\.webp$/) ?? [];
	if (!picture) return;
	for (const name of await caches.keys()) {
		const cache = await caches.open(name);
		const size = (await cache.keys()).find(({ url }) => new URL(url).pathname.startsWith(picture));
		if (size) return cache.match(size, { ignoreVary: true });
	}
}

/** Browsers ask for songs in parts, and Safari plays nothing when it gets the whole file instead. */
async function part(saved, range) {
	const [, from, to] = range?.match(/^bytes=(\d*)-(\d*)$/) ?? [];
	if (!from && !to) return saved;

	const file = await saved.blob();
	const last = file.size - 1;
	const start = from ? Number(from) : Math.max(file.size - Number(to), 0);
	const end = from && to ? Math.min(Number(to), last) : last;
	if (start > end) {
		const headers = { "Content-Range": `bytes */${file.size}` };
		return new Response(null, { status: 416, headers });
	}
	return new Response(file.slice(start, end + 1), {
		status: 206,
		headers: {
			"Accept-Ranges": "bytes",
			"Content-Length": String(end - start + 1),
			"Content-Range": `bytes ${start}-${end}/${file.size}`,
			"Content-Type": saved.headers.get("Content-Type"),
		},
	});
}
