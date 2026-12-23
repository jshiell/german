/// Stores the whole app at install, so it runs offline. The decisions are in `#lib/offline/cache.ts`.
import { self } from '$app/service-worker';
import { immutable, assets } from '$app/manifest';
import { version } from '$app/env';
import {
	answer,
	cacheName,
	httpCacheMode,
	precacheUrls,
	responseToStore,
	staleCaches
} from '#lib/offline/cache.ts';

const worker = self.location.href;
const current = cacheName(version);
const urls = precacheUrls({ immutable, assets }, worker);
const precached = new Set(urls);

async function store() {
	const cache = await caches.open(current);
	await Promise.all(
		urls.map(async (url) => {
			const response = await fetch(url, { cache: httpCacheMode(url) });
			await cache.put(url, await responseToStore(url, response, version));
		})
	);
}

async function takeOver() {
	const stale = staleCaches(await caches.keys(), current);
	await Promise.all(stale.map((name) => caches.delete(name)));
	await self.clients.claim();
}

// Nothing to store means the dev server, where the worker must stay out of the way.
if (urls.length > 0) {
	// No skipWaiting: a new version waits until every tab is closed, so a study session never
	// changes version under the learner.
	self.addEventListener('install', (event) => event.waitUntil(store()));
	self.addEventListener('activate', (event) => event.waitUntil(takeOver()));
	self.addEventListener('fetch', (event) => {
		const response = answer(event.request, {
			worker,
			version,
			precached,
			match: async (url) => (await caches.open(current)).match(url, { ignoreVary: true }),
			fetch: () => fetch(event.request)
		});
		if (response) event.respondWith(response);
	});
}
