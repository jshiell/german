import 'fake-indexeddb/auto';
import { randomUUID } from 'node:crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import type { GrammarPoint } from '#lib/content/schema.ts';
import { itemFor } from '#lib/grammar/points.ts';
import { reviewPoint } from '#lib/grammar/review.ts';
import { openProgressStore } from '#lib/progress/idb-store.ts';
import { parseSchedule } from '#lib/scheduling/schedule.ts';
import { createScheduler, type Scheduler } from '#lib/scheduling/scheduler.ts';

const now = Date.parse('2026-06-01T10:00:00Z');

const point: GrammarPoint = {
	id: 'sein',
	level: 'A1',
	title: 'sein',
	explanation: 'x',
	reviewed: true,
	items: ['ich', 'du', 'wir'].map((who) => ({
		id: `sein-${who}`,
		type: 'typed' as const,
		sentence: '___ x',
		translation: 'x',
		accepted: ['x'],
		reviewed: true
	}))
};

describe('reviewPoint', () => {
	let scheduler: Scheduler;

	beforeAll(async () => {
		scheduler = await createScheduler();
	});

	const openStore = () => openProgressStore({ name: `progress-${randomUUID()}` });

	it('writes a point record without a direction, and one log entry', async () => {
		const store = await openStore();
		const { dueAt } = await reviewPoint({ scheduler, store, point, grade: 'good', now });
		const record = await store.getRecord('point:sein');
		expect(record).toMatchObject({
			key: 'point:sein',
			kind: 'point',
			itemId: 'sein',
			suspended: false,
			updatedAt: now
		});
		expect(record).not.toHaveProperty('direction');
		expect(parseSchedule(record?.schedule)?.dueAt.getTime()).toBe(dueAt);
		expect(await store.listReviewLog()).toEqual([{ key: 'point:sein', at: now, grade: 'good' }]);
		store.close();
	});

	it('returns how many times the point has been reviewed', async () => {
		const store = await openStore();
		const first = await reviewPoint({ scheduler, store, point, grade: 'again', now });
		const second = await reviewPoint({ scheduler, store, point, grade: 'good', now: now + 1000 });
		expect([first.reps, second.reps]).toEqual([1, 2]);
		store.close();
	});

	it('re-queues a wrong answer sooner than a right one (guard: scheduler)', async () => {
		const wrongStore = await openStore();
		const rightStore = await openStore();
		const wrong = await reviewPoint({
			scheduler,
			store: wrongStore,
			point,
			grade: 'again',
			now
		});
		const right = await reviewPoint({
			scheduler,
			store: rightStore,
			point,
			grade: 'good',
			now
		});
		expect(wrong.dueAt).toBeLessThan(right.dueAt);
		wrongStore.close();
		rightStore.close();
	});

	it('moves on to the next item after each review, right or wrong (guard: reps)', async () => {
		const store = await openStore();
		const shown = [itemFor(point, 0).id];
		for (const grade of ['again', 'good'] as const) {
			const { reps } = await reviewPoint({ scheduler, store, point, grade, now });
			shown.push(itemFor(point, reps).id);
		}
		expect(shown).toEqual(['sein-ich', 'sein-du', 'sein-wir']);
		store.close();
	});
});
