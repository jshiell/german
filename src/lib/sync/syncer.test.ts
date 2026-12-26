import 'fake-indexeddb/auto';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openProgressStore } from '#lib/progress/idb-store.ts';
import type { ProgressStore } from '#lib/progress/store.ts';
import { cardRecord } from '#lib/progress/store.contract.ts';
import { syncOnce, type SyncResult } from '#lib/sync/exchange.ts';
import { createSyncer } from '#lib/sync/syncer.svelte.ts';
import { createSyncHandler } from '../../../deploy/sync/documents.ts';

const CODE = '0123456789ABCDEF';
const OK: SyncResult = { merged: false, error: null };

let store: ProgressStore;

beforeEach(async () => {
	store = await openProgressStore({ name: `progress-${randomUUID()}` });
	// Only these: `fake-indexeddb` needs a real `setImmediate`.
	vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
});

afterEach(() => {
	vi.useRealTimers();
	store.close();
});

function syncerWith(sync = vi.fn<typeof syncOnce>(async () => OK)) {
	return { sync, syncer: createSyncer({ getStore: async () => store, sync }) };
}

/** Lets the store's requests finish. */
const settle = async () => {
	for (let i = 0; i < 20; i++) await new Promise((resolve) => setImmediate(resolve));
};

describe('when to sync', () => {
	it('never, with no code', async () => {
		const { sync, syncer } = syncerWith();

		await syncer.now();
		syncer.changed();
		await vi.advanceTimersByTimeAsync(60_000);
		await settle();

		expect(sync).not.toHaveBeenCalled();
	});

	it('at once when asked to', async () => {
		await store.setSyncCode(CODE);
		const { sync, syncer } = syncerWith();

		await syncer.now();

		expect(sync).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ store, code: CODE }));
	});

	it('30 seconds after the last change', async () => {
		await store.setSyncCode(CODE);
		const { sync, syncer } = syncerWith();

		syncer.changed();
		await vi.advanceTimersByTimeAsync(20_000);
		syncer.changed();
		await vi.advanceTimersByTimeAsync(29_999);
		await settle();
		expect(sync).not.toHaveBeenCalled();

		await vi.advanceTimersByTimeAsync(1);
		await settle();
		expect(sync).toHaveBeenCalledOnce();
	});

	it('once more, after the one under way, however often it is asked meanwhile', async () => {
		await store.setSyncCode(CODE);
		let finish!: () => void;
		let running = 0;
		let most = 0;
		const { sync, syncer } = syncerWith(
			vi.fn(async () => {
				most = Math.max(most, ++running);
				if (sync.mock.calls.length === 1) await new Promise<void>((resolve) => (finish = resolve));
				running--;
				return OK;
			})
		);
		const first = syncer.now();
		await settle();

		const others = [syncer.now(), syncer.now()];
		finish();
		await Promise.all([first, ...others]);

		expect(sync).toHaveBeenCalledTimes(2);
		expect(most).toBe(1);
	});
});

describe('what a sync reports', () => {
	const failed = (merged = false): SyncResult => ({ merged, error: 'No.' });

	/** A syncer whose syncs end as given, in turn. */
	async function paired(...results: SyncResult[]) {
		await store.setSyncCode(CODE);
		const sync = vi.fn<typeof syncOnce>();
		for (const result of results) sync.mockResolvedValueOnce(result);
		const at = { now: 500 };
		return {
			at,
			syncer: createSyncer({ getStore: async () => store, sync, clock: { now: () => at.now } })
		};
	}

	it('is the failure, until a sync succeeds', async () => {
		const { syncer } = await paired(failed(), OK);

		await syncer.now();
		expect(syncer.error).toBe('No.');
		expect(syncer.lastSyncAt).toBeNull();

		await syncer.now();
		expect(syncer.error).toBeNull();
		expect(syncer.lastSyncAt).toBe(500);
		expect(await store.getLastSyncAt()).toBe(500);
	});

	it('is a failure to open the store', async () => {
		const syncer = createSyncer({ getStore: () => Promise.reject(new Error('Closed.')) });

		await syncer.now();

		expect(syncer.error).toBe('Closed.');
	});

	it('is forgotten once another tab has stopped syncing', async () => {
		const { syncer } = await paired(failed());
		await syncer.now();
		await store.clearSyncCode();

		await syncer.now();

		expect(syncer.error).toBeNull();
	});

	it('of a join that failed is forgotten when the page is loaded again', async () => {
		const { syncer } = await paired();
		await store.clearSyncCode();
		await syncer.join('hello');

		await syncer.load();

		expect(syncer.error).toBeNull();
	});

	it('is a success when only the time could not be stored', async () => {
		const { syncer } = await paired(OK);
		vi.spyOn(store, 'setLastSyncAt').mockRejectedValue(new Error('full'));

		await syncer.now();

		expect(syncer.error).toBeNull();
		expect(syncer.lastSyncAt).toBe(500);
	});

	it('goes to listeners only when something came in, also when the send then failed', async () => {
		const { syncer } = await paired(OK, { merged: true, error: null }, failed(true), failed());
		const listener = vi.fn();
		syncer.onMerged(listener);

		for (const calls of [0, 1, 2, 2]) {
			await syncer.now();
			expect(listener).toHaveBeenCalledTimes(calls);
		}
	});

	it('no longer goes to a removed listener', async () => {
		const { syncer } = await paired({ merged: true, error: null });
		const listener = vi.fn();
		const remove = syncer.onMerged(listener);

		remove();
		await syncer.now();

		expect(listener).not.toHaveBeenCalled();
	});

	it('includes the stored code and time once loaded', async () => {
		const { syncer } = await paired();
		await store.setLastSyncAt(42, CODE);

		await syncer.load();

		expect(syncer.code).toBe(CODE);
		expect(syncer.lastSyncAt).toBe(42);
	});
});

describe('beginning, joining and stopping', () => {
	const syncer = (sync: typeof syncOnce) => createSyncer({ getStore: async () => store, sync });

	it('begins with a new code, stored once the first sync succeeds', async () => {
		let during: string | null = 'unread';
		const sync = vi.fn<typeof syncOnce>(async () => {
			during = await store.getSyncCode();
			return OK;
		});
		const s = syncer(sync);

		await s.begin();

		const [{ code, joining }] = sync.mock.calls[0]!;
		expect(code).toMatch(/^[0-9A-HJKMNP-TV-Z]{16}$/);
		expect(joining).toBeFalsy();
		expect(during).toBeNull();
		expect(await store.getSyncCode()).toBe(code);
		expect(s.code).toBe(code);
		expect(s.lastSyncAt).not.toBeNull();
	});

	it('stores no code when the first sync fails', async () => {
		const s = syncer(async () => ({ merged: false, error: 'No.' }));

		await s.begin();
		expect(s.error).toBe('No.');
		await s.join('0123-4567-89AB-CDEF');

		expect(await store.getSyncCode()).toBeNull();
		expect(s.code).toBeNull();
	});

	it('joins with the code typed', async () => {
		const sync = vi.fn<typeof syncOnce>(async () => ({ merged: true, error: null }));
		const s = syncer(sync);
		const listener = vi.fn();
		s.onMerged(listener);

		await s.join('0123 4567 89ab cdef');

		expect(sync).toHaveBeenCalledWith(expect.objectContaining({ code: CODE, joining: true }));
		expect(await store.getSyncCode()).toBe(CODE);
		expect(listener).toHaveBeenCalledOnce();
	});

	it('sends nothing for text that is not a code', async () => {
		const sync = vi.fn<typeof syncOnce>(async () => OK);
		const s = syncer(sync);

		await s.join('hello');

		expect(s.error).toBe('That is not a sync code.');
		expect(sync).not.toHaveBeenCalled();
	});

	it('shows the code another tab stored meanwhile', async () => {
		const s = syncer(async () => {
			await store.setSyncCode(CODE);
			return OK;
		});

		await s.begin();

		expect(s.code).toBe(CODE);
	});

	it('forgets the code when stopped', async () => {
		await store.setSyncCode(CODE);
		const s = syncer(async () => ({ merged: false, error: 'No.' }));
		await s.now();

		await s.stop();

		expect(await store.getSyncCode()).toBeNull();
		expect([s.code, s.error, s.lastSyncAt]).toEqual([null, null, null]);
	});

	it.each(['begin', 'join'] as const)('cancels a %s under way', async (action) => {
		let finish!: () => void;
		let signal: AbortSignal | undefined;
		const s = syncer(async (input) => {
			signal = input.signal;
			await new Promise<void>((resolve) => (finish = resolve));
			return OK;
		});
		const doing = action === 'begin' ? s.begin() : s.join(CODE);
		await settle();

		await s.stop();
		finish();
		await doing;

		expect(signal?.aborted).toBe(true);
		expect(await store.getSyncCode()).toBeNull();
		expect(s.code).toBeNull();
	});

	describe('during a sync with the server', () => {
		let dir: string;

		beforeEach(async () => {
			dir = await mkdtemp(join(tmpdir(), 'sync-'));
		});
		afterEach(() => rm(dir, { recursive: true, force: true }));

		it.each(['the same syncer', 'another on the same database'])(
			'stops %s from storing the code again or merging',
			async (which) => {
				const server = createServer(createSyncHandler({ dir }));
				await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
				const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
				const toServer: typeof fetch = (path, init) => fetch(`${url}${path as string}`, init);
				const other = await openProgressStore({ name: `progress-${randomUUID()}` });
				await other.setSyncCode(CODE);
				await other.putRecord(cardRecord('trinken'));
				await syncOnce({ store: other, code: CODE, fetch: toServer });
				other.close();
				await store.setSyncCode(CODE);

				const another = createSyncer({ getStore: async () => store });
				// Stops once the server has answered, so just before the merge.
				const stopped: typeof fetch = async (path, init) => {
					const response = await toServer(path, init);
					await (which === 'the same syncer' ? s : another).stop();
					return response;
				};
				const s: ReturnType<typeof createSyncer> = createSyncer({
					getStore: async () => store,
					sync: (input) => syncOnce({ ...input, fetch: stopped })
				});

				await s.now();

				expect(await store.getSyncCode()).toBeNull();
				expect(await store.listRecords()).toEqual([]);
				expect(s.error).toBeNull();
				expect(s.lastSyncAt).toBeNull();
				server.closeAllConnections();
				server.close();
			}
		);
	});
});
