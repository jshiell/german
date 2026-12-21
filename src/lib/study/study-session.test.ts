import 'fake-indexeddb/auto';
import { randomUUID } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { openProgressStore } from '#lib/progress/idb-store.ts';
import { cardRecord } from '#lib/progress/store.contract.ts';
import type { ProgressStore } from '#lib/progress/store.ts';
import { createStudySession } from '#lib/study/study-session.svelte.ts';
import { fixedClock } from '#lib/time/clock.ts';
import { dayKey } from '#lib/time/day.ts';

const NOW = Date.UTC(2026, 5, 15, 12);

interface Item {
	key: string;
}

async function freshStore(): Promise<ProgressStore> {
	return openProgressStore({ name: `study-${randomUUID()}` });
}

function setup(overrides: Partial<Parameters<typeof createStudySession<Item>>[0]> = {}) {
	const queueFor = vi.fn((): Item[] => [{ key: 'a' }, { key: 'b' }]);
	const openStore = vi.fn(freshStore);
	const session = createStudySession<Item>({
		kind: 'cards',
		queueFor,
		openStore,
		clock: fixedClock(NOW),
		...overrides
	});
	return { session, queueFor, openStore };
}

const DAY_MS = 24 * 3600 * 1000;

/** A queue that grows with `extra` up to a cap, so a step can run out of new items. */
function growingQueue(cap: number) {
	return vi.fn(({ extra }: { extra: number }): Item[] =>
		Array.from({ length: Math.min(2 + extra, cap) }, (_, index) => ({ key: `k${index}` }))
	);
}

describe('allowance', () => {
	it('passes today’s stored extra for the kind to queueFor', async () => {
		const store = await freshStore();
		await store.setAllowance({ day: dayKey(NOW), cards: 10, points: 3 });
		const { session, queueFor } = setup({ openStore: async () => store, step: 10 });

		await session.start();

		expect(queueFor).toHaveBeenCalledWith(expect.objectContaining({ extra: 10 }));
	});

	it('reads the points extra for a points session', async () => {
		const store = await freshStore();
		await store.setAllowance({ day: dayKey(NOW), cards: 10, points: 3 });
		const { session, queueFor } = setup({ openStore: async () => store, kind: 'points', step: 5 });

		await session.start();

		expect(queueFor).toHaveBeenCalledWith(expect.objectContaining({ extra: 3 }));
	});

	it('ignores a grant from another day', async () => {
		const store = await freshStore();
		await store.setAllowance({ day: dayKey(NOW - 3 * DAY_MS), cards: 10, points: 0 });
		const { session, queueFor } = setup({ openStore: async () => store, step: 10 });

		await session.start();

		expect(queueFor).toHaveBeenCalledWith(expect.objectContaining({ extra: 0 }));
	});

	it('uses no extra and offers no more when there is no step', async () => {
		const store = await freshStore();
		await store.setAllowance({ day: dayKey(NOW), cards: 10, points: 0 });
		const { session } = setup({ openStore: async () => store, queueFor: growingQueue(9) });

		await session.start();

		expect(session.moreAvailable).toBe(false);
		expect(session.session?.queue).toHaveLength(2);
	});

	it('offers more only while a step would add to the queue', async () => {
		const open = await freshStore();
		const withRoom = setup({ openStore: async () => open, step: 10, queueFor: growingQueue(5) });
		await withRoom.session.start();
		expect(withRoom.session.moreAvailable).toBe(true);

		const full = await freshStore();
		await full.setAllowance({ day: dayKey(NOW), cards: 10, points: 0 });
		const atCap = setup({ openStore: async () => full, step: 10, queueFor: growingQueue(5) });
		await atCap.session.start();
		expect(atCap.session.moreAvailable).toBe(false);
	});
});

describe('start', () => {
	it('opens nothing until start() is called', () => {
		const { openStore } = setup();
		expect(openStore).not.toHaveBeenCalled();
	});

	it('loads a session from the queue and exposes the stored records', async () => {
		const store = await freshStore();
		const record = cardRecord('essen');
		await store.putRecord(record);
		const { session, queueFor } = setup({ openStore: async () => store });

		await session.start();

		expect(session.session?.queue).toEqual([{ key: 'a' }, { key: 'b' }]);
		expect(session.records).toEqual([record]);
		expect(queueFor).toHaveBeenCalledWith({ records: [record], log: [], now: NOW, extra: 0 });
		expect(session.storeError).toBeNull();
	});
});
