import 'fake-indexeddb/auto';
import { randomUUID } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openProgressStore } from '#lib/progress/idb-store.ts';
import type { ProgressStore } from '#lib/progress/store.ts';
import type { syncOnce, SyncResult } from '#lib/sync/exchange.ts';
import { createSyncer } from '#lib/sync/syncer.svelte.ts';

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
