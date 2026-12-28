import 'fake-indexeddb/auto';
import { randomUUID } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { openProgressStore } from '#lib/progress/idb-store.ts';
import { cardRecord } from '#lib/progress/store.contract.ts';
import type { ProgressStore } from '#lib/progress/store.ts';
import { serialiseSchedule } from '#lib/scheduling/schedule.ts';
import { createScheduler, grade } from '#lib/scheduling/scheduler.ts';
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

	it('uses no extra and offers no more when there is no kind, whatever the step', async () => {
		const store = await freshStore();
		await store.setAllowance({ day: dayKey(NOW), cards: 10, points: 10 });
		const { session } = setup({
			openStore: async () => store,
			kind: undefined,
			step: 10,
			queueFor: growingQueue(9)
		});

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

describe('daily limit', () => {
	async function storeWithLimits() {
		const store = await freshStore();
		await store.setLimit('cards', 7);
		await store.setLimit('points', 2);
		return store;
	}

	it.each([
		['cards', 7],
		['points', 2]
	] as const)('passes the stored %s limit to queueFor', async (kind, newPerDay) => {
		const store = await storeWithLimits();
		const { session, queueFor } = setup({ openStore: async () => store, kind });

		await session.start();

		expect(queueFor).toHaveBeenCalledWith(expect.objectContaining({ newPerDay }));
	});

	it('passes no limit to a session that has no kind', async () => {
		const store = await storeWithLimits();
		const { session, queueFor } = setup({ openStore: async () => store, kind: undefined });

		await session.start();

		expect(queueFor).toHaveBeenCalledWith(expect.objectContaining({ newPerDay: undefined }));
	});
});

describe('more', () => {
	it('stores a grant, reloads, and passes the larger extra to queueFor', async () => {
		const store = await freshStore();
		const queueFor = growingQueue(50);
		const { session } = setup({ openStore: async () => store, step: 10, queueFor });
		await session.start();

		await session.more();

		expect(await store.getAllowance()).toEqual({ day: dayKey(NOW), cards: 10, points: 0 });
		expect(queueFor).toHaveBeenLastCalledWith(expect.objectContaining({ extra: 10 }));
		expect(session.session?.queue).toHaveLength(12);
		expect(session.morePending).toBe(false);
	});

	it('is pending while the grant is saved and ignores a second call', async () => {
		const store = await freshStore();
		const setAllowance = vi.fn(store.setAllowance.bind(store));
		const { session } = setup({
			openStore: async () => ({ ...store, setAllowance }),
			step: 10,
			queueFor: growingQueue(50)
		});
		await session.start();

		const first = session.more();
		expect(session.morePending).toBe(true);
		await session.more();
		await first;

		expect(setAllowance).toHaveBeenCalledTimes(1);
		expect(session.morePending).toBe(false);
	});

	it('reports a failed save and clears the pending flag', async () => {
		const store = await freshStore();
		const { session } = setup({
			openStore: async () => ({
				...store,
				setAllowance: () => Promise.reject(new Error('disk full'))
			}),
			step: 10
		});
		await session.start();

		await session.more();

		expect(session.saveError).toBe('disk full');
		expect(session.storeError).toBeNull();
		expect(session.morePending).toBe(false);
	});

	it('reports a failed read after the grant as a failed load', async () => {
		const store = await freshStore();
		let granted = false;
		const { session } = setup({
			openStore: async () => ({
				...store,
				setAllowance: async () => {
					granted = true;
				},
				listRecords: () => (granted ? Promise.reject(new Error('corrupt')) : store.listRecords())
			}),
			step: 10
		});
		await session.start();

		await session.more();

		expect(session.storeError).toBe('corrupt');
		expect(session.saveError).toBeNull();
	});

	it('does nothing without a step', async () => {
		const store = await freshStore();
		const { session } = setup({ openStore: async () => store });
		await session.start();

		await session.more();

		expect(await store.getAllowance()).toBeNull();
	});
});

describe('failures', () => {
	it('start() resolves and reports when the store will not open', async () => {
		const { session } = setup({ openStore: () => Promise.reject(new Error('blocked')) });

		await expect(session.start()).resolves.toBeUndefined();

		expect(session.storeError).toBe('blocked');
	});

	it('start() resolves and reports when the scheduler cannot be made', async () => {
		const { session } = setup({ makeScheduler: () => Promise.reject(new Error('no fsrs')) });

		await expect(session.start()).resolves.toBeUndefined();

		expect(session.storeError).toBe('no fsrs');
	});

	it('start() resolves and reports when the records cannot be read', async () => {
		const store = await freshStore();
		const { session } = setup({
			openStore: async () => ({ ...store, listRecords: () => Promise.reject(new Error('corrupt')) })
		});

		await expect(session.start()).resolves.toBeUndefined();

		expect(session.storeError).toBe('corrupt');
	});

	it('fail() keeps an Error’s message and stringifies anything else', () => {
		const { session } = setup();

		session.fail(new Error('x'));
		expect(session.storeError).toBe('x');

		session.fail(42);
		expect(session.storeError).toBe('42');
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
		expect(queueFor).toHaveBeenCalledWith({
			records: [record],
			log: [],
			now: NOW,
			extra: 0,
			newPerDay: 10
		});
		expect(session.storeError).toBeNull();
	});
});

describe('grade', () => {
	it('saves the current item, and advance() moves on', async () => {
		const review = vi.fn(() => Promise.resolve({ dueAt: NOW + 30 * DAY_MS }));
		const { session } = setup({ review });
		await session.start();

		await session.grade('good');

		expect(review).toHaveBeenCalledWith(
			expect.objectContaining({ item: { key: 'a' }, grade: 'good', now: NOW })
		);
		expect(session.session?.queue[0]).toEqual({ key: 'a' });

		session.advance();

		expect(session.session?.queue).toEqual([{ key: 'b' }]);
	});

	it('ignores a second grade while the first is saving', async () => {
		const review = vi.fn(() => Promise.resolve({ dueAt: NOW }));
		const { session } = setup({ review });
		await session.start();

		const first = session.grade('good');
		await expect(session.grade('good')).resolves.toBeUndefined();
		await first;

		expect(review).toHaveBeenCalledTimes(1);
	});

	it('refuses another grade until advance()', async () => {
		const review = vi.fn(() => Promise.resolve({ dueAt: NOW }));
		const { session } = setup({ review });
		await session.start();

		await session.grade('good');
		await session.grade('good');
		expect(review).toHaveBeenCalledTimes(1);

		session.advance();
		await session.grade('good');
		expect(review).toHaveBeenCalledTimes(2);
	});

	it('reports a failed save, keeps nothing and allows a retry', async () => {
		const review = vi
			.fn(() => Promise.resolve({ dueAt: NOW }))
			.mockRejectedValueOnce(new Error('disk full'));
		const { session } = setup({ review });
		await session.start();

		await expect(session.grade('good')).resolves.toBeUndefined();
		session.advance();

		expect(session.saveError).toBe('disk full');
		expect(session.storeError).toBeNull();
		expect(session.session?.queue[0]).toEqual({ key: 'a' });
		await session.grade('good');
		expect(review).toHaveBeenCalledTimes(2);
		expect(session.saveError).toBeNull();
	});
});

describe('suspend', () => {
	it('saves the current item and drops it on advance(), without counting a grade', async () => {
		const suspend = vi.fn(() => Promise.resolve());
		const { session } = setup({ suspend });
		await session.start();

		await expect(session.suspend()).resolves.toBe(true);

		expect(suspend).toHaveBeenCalledWith(expect.objectContaining({ item: { key: 'a' }, now: NOW }));
		expect(session.session?.queue[0]).toEqual({ key: 'a' });

		session.advance();

		expect(session.session?.queue).toEqual([{ key: 'b' }]);
		expect(session.session?.counts.good).toBe(0);
	});

	it('excludes grading, and grading excludes it, until advance()', async () => {
		const review = vi.fn(() => Promise.resolve({ dueAt: NOW }));
		const suspend = vi.fn(() => Promise.resolve());
		const { session } = setup({ review, suspend });
		await session.start();

		const suspending = session.suspend();
		await session.grade('good');
		await expect(session.suspend()).resolves.toBe(false);
		await suspending;
		await session.grade('good');
		expect(review).not.toHaveBeenCalled();
		expect(suspend).toHaveBeenCalledTimes(1);
		session.advance();

		const grading = session.grade('good');
		await expect(session.suspend()).resolves.toBe(false);
		await grading;
		await expect(session.suspend()).resolves.toBe(false);
		expect(suspend).toHaveBeenCalledTimes(1);
	});

	it('reports a failed save and keeps the item', async () => {
		const suspend = vi.fn(() => Promise.reject(new Error('disk full')));
		const { session } = setup({ suspend });
		await session.start();

		await expect(session.suspend()).resolves.toBe(false);
		session.advance();

		expect(session.saveError).toBe('disk full');
		expect(session.storeError).toBeNull();
		expect(session.session?.queue[0]).toEqual({ key: 'a' });
	});
});

/** A record that has really been graded, so its schedule reads as started. */
async function startedRecord(itemId: string) {
	const schedule = await grade(await createScheduler(), null, 'good', NOW);
	return cardRecord(itemId, { schedule: serialiseSchedule(schedule) });
}

describe('isNew', () => {
	it('is false for a suspended item that was never graded', async () => {
		const store = await freshStore();
		const suspended = cardRecord('essen', { suspended: true, schedule: {} });
		await store.putRecord(suspended);
		const { session } = setup({ openStore: async () => store });
		await session.start();

		expect(session.isNew(suspended.key)).toBe(false);
	});

	it('is true until the item has a started schedule or is graded', async () => {
		const store = await freshStore();
		const started = await startedRecord('essen');
		await store.putRecord(started);
		const review = vi.fn(() => Promise.resolve({ dueAt: NOW }));
		const { session } = setup({ openStore: async () => store, review });
		await session.start();

		expect(session.isNew('a')).toBe(true);
		expect(session.isNew(started.key)).toBe(false);

		await session.grade('again');

		expect(session.isNew('a')).toBe(false);
	});
});

describe('markKnown', () => {
	const three = () => [{ key: 'a' }, { key: 'b' }, { key: 'c' }];

	it('drops the marked items on advance(), without counting a grade', async () => {
		const markKnown = vi.fn(() => Promise.resolve(['a', 'b']));
		const { session } = setup({ markKnown, queueFor: three });
		await session.start();

		await expect(session.markKnown()).resolves.toBe(true);

		expect(markKnown).toHaveBeenCalledWith(
			expect.objectContaining({ item: { key: 'a' }, now: NOW })
		);
		session.advance();
		expect(session.session?.queue).toEqual([{ key: 'c' }]);
		expect(session.session?.counts).toEqual({ again: 0, hard: 0, good: 0, easy: 0 });
	});

	it('reads the records again, even when nothing was marked', async () => {
		const store = await freshStore();
		const record = await startedRecord('essen');
		const { session } = setup({
			openStore: async () => store,
			markKnown: async () => {
				await store.putRecord(record);
				return [];
			}
		});
		await session.start();

		await expect(session.markKnown()).resolves.toBe(false);

		expect(session.records).toEqual([record]);
		expect(session.session?.queue).toHaveLength(2);
	});

	it('refills with the next new items, not ones that have since come due', async () => {
		const store = await freshStore();
		const due = await startedRecord('essen');
		await store.putRecord(due);
		let queue = [{ key: 'a' }, { key: 'b' }];
		const { session } = setup({
			openStore: async () => store,
			queueFor: () => queue,
			markKnown: async () => {
				queue = [{ key: due.key }, { key: 'b' }, { key: 'c' }];
				return ['a'];
			}
		});
		await session.start();

		await session.markKnown();
		session.advance();

		expect(session.session?.queue).toEqual([{ key: 'b' }, { key: 'c' }]);
	});

	it('stops offering more once marking has used up the new items', async () => {
		let cap = 5;
		const { session } = setup({
			step: 10,
			queueFor: ({ extra }) => growingQueue(cap)({ extra }),
			markKnown: async () => {
				cap = 2;
				return ['k0'];
			}
		});
		await session.start();
		expect(session.moreAvailable).toBe(true);

		await session.markKnown();

		expect(session.moreAvailable).toBe(false);
	});

	it('reports a failed save and keeps the item', async () => {
		const { session } = setup({ markKnown: () => Promise.reject(new Error('disk full')) });
		await session.start();

		await expect(session.markKnown()).resolves.toBe(false);
		session.advance();

		expect(session.saveError).toBe('disk full');
		expect(session.storeError).toBeNull();
		expect(session.session?.queue[0]).toEqual({ key: 'a' });
	});

	it('reports a failed read after marking as a failed load', async () => {
		const store = await freshStore();
		let marked = false;
		const { session } = setup({
			openStore: async () => ({
				...store,
				listRecords: () => (marked ? Promise.reject(new Error('corrupt')) : store.listRecords())
			}),
			markKnown: async () => {
				marked = true;
				return ['a'];
			}
		});
		await session.start();

		await expect(session.markKnown()).resolves.toBe(false);

		expect(session.storeError).toBe('corrupt');
		expect(session.saveError).toBeNull();
	});

	it('excludes every other save, and they exclude it, until advance()', async () => {
		const markKnown = vi.fn(() => Promise.resolve(['a']));
		const review = vi.fn(() => Promise.resolve({ dueAt: NOW }));
		const suspend = vi.fn(() => Promise.resolve());
		const { session } = setup({ markKnown, review, suspend });
		await session.start();

		const marking = session.markKnown();
		await expect(session.markKnown()).resolves.toBe(false);
		await session.grade('good');
		await expect(session.suspend()).resolves.toBe(false);
		await marking;
		await expect(session.markKnown()).resolves.toBe(false);
		await session.grade('good');
		await expect(session.suspend()).resolves.toBe(false);
		expect(markKnown).toHaveBeenCalledTimes(1);
		expect(review).not.toHaveBeenCalled();
		expect(suspend).not.toHaveBeenCalled();
		session.advance();

		const grading = session.grade('good');
		await expect(session.markKnown()).resolves.toBe(false);
		await grading;
		await expect(session.markKnown()).resolves.toBe(false);
		session.advance();
		const suspending = session.suspend();
		await expect(session.markKnown()).resolves.toBe(false);
		await suspending;
		expect(markKnown).toHaveBeenCalledTimes(1);
	});
});
