import 'fake-indexeddb/auto';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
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
