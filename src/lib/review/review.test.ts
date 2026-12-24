import 'fake-indexeddb/auto';
import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import type { GrammarPoint, Word } from '#lib/content/schema.ts';
import type { FlashCard } from '#lib/flashcards/cards.ts';
import { openProgressStore } from '#lib/progress/idb-store.ts';
import type { ReviewItem } from '#lib/review/queue.ts';
import { reviewDueItem } from '#lib/review/review.ts';
import { createScheduler } from '#lib/scheduling/scheduler.ts';

const now = Date.parse('2026-06-01T10:00:00Z');

const card: FlashCard = {
	key: 'card:brot:de-en',
	direction: 'de-en',
	front: 'das Brot',
	back: 'bread',
	word: { id: 'brot' } as Word
};

const items: ReviewItem[] = [
	{ key: card.key, kind: 'card', card },
	{ key: 'point:sein', kind: 'point', point: { id: 'sein' } as GrammarPoint }
];

describe('reviewDueItem', () => {
	it('saves a card as a card and a point as a point, and returns the review count', async () => {
		const scheduler = await createScheduler();
		const store = await openProgressStore({ name: `progress-${randomUUID()}` });

		for (const item of items) {
			const saved = await reviewDueItem({ scheduler, store, item, grade: 'good', now });
			expect(saved.reps).toBe(1);
			expect(saved.dueAt).toBeGreaterThan(now);
		}

		expect(await store.getRecord('card:brot:de-en')).toMatchObject({
			kind: 'card',
			itemId: 'brot',
			direction: 'de-en'
		});
		expect(await store.getRecord('point:sein')).toMatchObject({ kind: 'point', itemId: 'sein' });
	});
});
