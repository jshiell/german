import 'fake-indexeddb/auto';
import { randomUUID } from 'node:crypto';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openProgressStore } from '#lib/progress/idb-store.ts';
import { cardRecord } from '#lib/progress/store.contract.ts';
import type { ProgressStore } from '#lib/progress/store.ts';
import { syncOnce } from '#lib/sync/exchange.ts';
import { createSyncHandler } from '../../../deploy/sync/documents.ts';

const CODE = '0123456789ABCDEF';

let dir: string;
let url: string;
let stop: () => Promise<void>;
const stores: ProgressStore[] = [];
/** The method of every request that reached the server. */
let requests: string[];

beforeEach(async () => {
	dir = await mkdtemp(join(tmpdir(), 'sync-'));
	const handle = createSyncHandler({ dir });
	requests = [];
	const server = createServer((request, response) => {
		requests.push(request.method!);
		handle(request, response);
	});
	await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
	url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
	stop = () =>
		new Promise((resolve) => {
			server.close(() => resolve());
			server.closeAllConnections();
		});
});

afterEach(async () => {
	await stop();
	for (const store of stores.splice(0)) store.close();
	await rm(dir, { recursive: true, force: true });
});

/** The browser's `fetch`, for the test server. */
const toServer: typeof fetch = (path, init) => fetch(`${url}${path as string}`, init);

/** A store that has this code, as a paired device does. */
async function paired() {
	const store = await openProgressStore({ name: `progress-${randomUUID()}` });
	stores.push(store);
	await store.setSyncCode(CODE);
	return store;
}

const sync = (store: ProgressStore, fetch = toServer) => syncOnce({ store, code: CODE, fetch });

const items = async (store: ProgressStore) =>
	(await store.listRecords()).map((record) => record.itemId).sort();

describe('one sync', () => {
	it('takes progress from one device to another and back', async () => {
		const phone = await paired();
		const laptop = await paired();
		await phone.putRecord(cardRecord('essen'));

		expect(await sync(phone)).toEqual({ merged: false, error: null });
		await laptop.putRecord(cardRecord('trinken'));
		expect(await sync(laptop)).toEqual({ merged: true, error: null });
		expect(await sync(phone)).toEqual({ merged: true, error: null });

		expect(await items(phone)).toEqual(['essen', 'trinken']);
		expect(await items(laptop)).toEqual(['essen', 'trinken']);
	});

	it('sends one GET and nothing else when in sync', async () => {
		const store = await paired();
		await store.putRecord(cardRecord('essen'));
		await sync(store);
		requests.length = 0;

		expect(await sync(store)).toEqual({ merged: false, error: null });

		expect(requests).toEqual(['GET']);
	});
});

describe('when another device got there first', () => {
	it('merges again and sends again', async () => {
		const phone = await paired();
		const laptop = await paired();
		await phone.putRecord(cardRecord('essen'));
		await laptop.putRecord(cardRecord('trinken'));
		let raced = false;
		const racing: typeof fetch = async (path, init) => {
			if (init?.method === 'PUT' && !raced) {
				raced = true;
				await sync(laptop);
			}
			return toServer(path, init);
		};

		expect(await sync(phone, racing)).toEqual({ merged: true, error: null });

		expect(await items(phone)).toEqual(['essen', 'trinken']);
		await sync(laptop);
		expect(await items(laptop)).toEqual(['essen', 'trinken']);
	});

	it('gives up after five tries', async () => {
		const store = await paired();
		let sends = 0;
		const refusing: typeof fetch = async (path, init) => {
			if (init?.method !== 'PUT') return toServer(path, init);
			sends++;
			return new Response(null, { status: 409, headers: { 'Sync-Service': '1' } });
		};

		expect(await sync(store, refusing)).toEqual({
			merged: false,
			error: 'The progress on the server kept changing. Try again.'
		});
		expect(sends).toBe(5);
	});
});

describe('joining', () => {
	const join_ = (store: ProgressStore) =>
		syncOnce({ store, code: CODE, fetch: toServer, joining: true });

	async function unpaired() {
		const store = await openProgressStore({ name: `progress-${randomUUID()}` });
		stores.push(store);
		return store;
	}

	it('needs a stored document, so that a mistyped code is an error', async () => {
		const store = await unpaired();
		await store.putRecord(cardRecord('essen'));

		expect(await join_(store)).toEqual({
			merged: false,
			error: 'No progress is stored under this code.'
		});
		expect(requests).toEqual(['GET']);
	});

	it('merges what is on the device with what is stored', async () => {
		const phone = await paired();
		await phone.putRecord(cardRecord('essen'));
		await sync(phone);
		const laptop = await unpaired();
		await laptop.putRecord(cardRecord('trinken'));

		expect(await join_(laptop)).toEqual({ merged: true, error: null });

		expect(await items(laptop)).toEqual(['essen', 'trinken']);
		await sync(phone);
		expect(await items(phone)).toEqual(['essen', 'trinken']);
		expect(await laptop.getSyncCode()).toBeNull();
	});

	it('is not needed to repair a server that lost the document', async () => {
		const store = await paired();
		await store.putRecord(cardRecord('essen'));
		await sync(store);
		await rm(dir, { recursive: true });
		await mkdir(dir);
		requests.length = 0;

		expect(await sync(store)).toEqual({ merged: false, error: null });
		expect(requests).toEqual(['GET', 'PUT']);
	});
});

/** Answers requests of one method in place of the server. */
const answering =
	(method: 'GET' | 'PUT', response: () => Response): typeof fetch =>
	async (path, init) =>
		(init?.method ?? 'GET') === method ? response() : toServer(path, init);

const fromService = (status: number) => () =>
	new Response(null, { status, headers: { 'Sync-Service': '1' } });

/** A paired device with a card of its own, and a server holding another device's card. */
async function oneCardEach() {
	const other = await paired();
	await other.putRecord(cardRecord('trinken'));
	await sync(other);
	const store = await paired();
	await store.putRecord(cardRecord('essen'));
	return store;
}

describe('an answer that is an error', () => {
	it.each([
		[
			'from no sync service',
			() => new Response('<html>', { status: 200 }),
			'This site has no sync service.'
		],
		['too large', fromService(413), 'The progress is too large for the server.'],
		[
			'too large, from a proxy',
			() => new Response(null, { status: 413 }),
			'The progress is too large for the server.'
		],
		[
			'a proxy with no service behind it',
			() => new Response(null, { status: 502 }),
			'The sync service is not answering (502).'
		],
		['another status', fromService(500), 'The server answered with an error (500).']
	])('gives its message and changes nothing: %s', async (_name, response, error) => {
		const store = await oneCardEach();

		expect(await sync(store, answering('GET', response))).toEqual({ merged: false, error });

		expect(await items(store)).toEqual(['essen']);
	});

	it.each([
		[fromService(413), 'The progress is too large for the server.'],
		[() => new Response('<html>'), 'This site has no sync service.']
	])('to a send keeps what was merged before it', async (response, error) => {
		const store = await oneCardEach();

		expect(await sync(store, answering('PUT', response))).toEqual({ merged: true, error });

		expect(await items(store)).toEqual(['essen', 'trinken']);
	});
});

describe('no answer', () => {
	const noNetwork = () => Promise.reject(new TypeError('Failed to fetch'));
	/** Never answers, but gives up when told to, as `fetch` does. */
	const silent: typeof fetch = (_path, init) =>
		new Promise((_resolve, reject) => {
			init?.signal?.addEventListener('abort', () => reject(init.signal!.reason));
		});

	afterEach(() => vi.unstubAllGlobals());

	it.each([
		['there is no network', noNetwork, 'The server could not be reached.'],
		['the server is silent', silent, 'The server did not answer in time.']
	])('says so when %s', async (_name, fetch, error) => {
		const store = await oneCardEach();

		expect(await syncOnce({ store, code: CODE, fetch, timeout: 20 })).toEqual({
			merged: false,
			error
		});
		expect(await items(store)).toEqual(['essen']);
	});

	it('keeps what was merged when the send gets no answer', async () => {
		const store = await oneCardEach();
		const lost: typeof fetch = (path, init) =>
			init?.method === 'PUT' ? noNetwork() : toServer(path, init);

		expect(await sync(store, lost)).toEqual({
			merged: true,
			error: 'The server could not be reached.'
		});
		expect(await items(store)).toEqual(['essen', 'trinken']);
	});

	it('says that syncing needs HTTPS where there is no way to hash', async () => {
		const store = await oneCardEach();
		vi.stubGlobal('crypto', { randomUUID });

		expect(await sync(store)).toEqual({ merged: false, error: 'Syncing needs HTTPS.' });
		expect(await items(store)).toEqual(['essen']);
	});
});

describe('a document that cannot be used', () => {
	it.each([
		['newer', '{"format":2}', 'Another device has a newer version of the app.'],
		['damaged', '{}', 'The synced progress on the server is damaged.']
	])('is left alone when it is %s', async (_name, text, start) => {
		const store = await oneCardEach();
		requests.length = 0;
		let sends = 0;
		const unusable: typeof fetch = async (path, init) => {
			if (init?.method === 'PUT') sends++;
			return new Response(text, { headers: { 'Sync-Service': '1' } });
		};

		const result = await sync(store, unusable);

		expect(result.merged).toBe(false);
		expect(result.error).toContain(start);
		expect(await items(store)).toEqual(['essen']);
		expect(sends).toBe(0);
	});
});
