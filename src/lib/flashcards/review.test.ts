import 'fake-indexeddb/auto';
import { randomUUID } from 'node:crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Word } from '#lib/content/schema.ts';
import type { FlashCard } from '#lib/flashcards/cards.ts';
import { reviewCard } from '#lib/flashcards/review.ts';
import { openProgressStore } from '#lib/progress/idb-store.ts';
import { parseSchedule } from '#lib/scheduling/schedule.ts';
import { createScheduler, type Scheduler } from '#lib/scheduling/scheduler.ts';

const now = Date.parse('2026-06-01T10:00:00Z');
const card: FlashCard = {
	key: 'card:brot:de-en',
	direction: 'de-en',
	front: 'das Brot',
	back: 'bread',
	word: { id: 'brot' } as Word
};

describe('reviewCard', () => {
	let scheduler: Scheduler;

	beforeAll(async () => {
		scheduler = await createScheduler();
	});

	const openStore = () => openProgressStore({ name: `progress-${randomUUID()}` });

	it('writes the record and the log entry together', async () => {
		const store = await openStore();
		const { dueAt } = await reviewCard({ scheduler, store, card, grade: 'good', now });
		const record = await store.getRecord(card.key);
		expect(record).toMatchObject({
			key: card.key,
			kind: 'card',
			itemId: 'brot',
			direction: 'de-en',
			suspended: false,
			updatedAt: now
		});
		expect(parseSchedule(record?.schedule)?.dueAt.getTime()).toBe(dueAt);
		expect(await store.listReviewLog()).toEqual([{ key: card.key, at: now, grade: 'good' }]);
		store.close();
	});

	it('updates the same record on a second review', async () => {
		const store = await openStore();
		await reviewCard({ scheduler, store, card, grade: 'good', now });
		const second = await reviewCard({ scheduler, store, card, grade: 'good', now: now + 5_000 });
		expect(second.dueAt - (now + 5_000)).toBe(2 * 24 * 3_600_000);
		expect(await store.listRecords()).toHaveLength(1);
		expect(await store.listReviewLog()).toHaveLength(2);
		store.close();
	});

	it('keeps a suspended flag', async () => {
		const store = await openStore();
		await reviewCard({ scheduler, store, card, grade: 'good', now });
		const record = (await store.getRecord(card.key))!;
		await store.putRecord({ ...record, suspended: true });
		await reviewCard({ scheduler, store, card, grade: 'good', now: now + 5_000 });
		expect((await store.getRecord(card.key))?.suspended).toBe(true);
		store.close();
	});
});
