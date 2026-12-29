import 'fake-indexeddb/auto';
import { randomUUID } from 'node:crypto';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Content, Deck, Word } from '#lib/content/schema.ts';
import { cardsForDeck, type FlashCard } from '#lib/flashcards/cards.ts';
import { buildQueue } from '#lib/flashcards/queue.ts';
import { listSuspended, markWordKnown, reviewCard, setSuspended } from '#lib/flashcards/review.ts';
import { openProgressStore } from '#lib/progress/idb-store.ts';
import type { ProgressStore } from '#lib/progress/store.ts';
import { buildReviewQueue } from '#lib/review/queue.ts';
import { parseSchedule, serialiseSchedule } from '#lib/scheduling/schedule.ts';
import { createScheduler, grade, type Scheduler } from '#lib/scheduling/scheduler.ts';
import { startOfNextDay } from '#lib/time/day.ts';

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

describe('suspending', () => {
	let scheduler: Scheduler;

	beforeAll(async () => {
		scheduler = await createScheduler();
	});

	const openStore = () => openProgressStore({ name: `progress-${randomUUID()}` });

	it('creates a new-card record when the card has none', async () => {
		const store = await openStore();
		await setSuspended({ store, card, suspended: true, now });
		expect(await store.getRecord(card.key)).toMatchObject({
			suspended: true,
			schedule: {},
			itemId: 'brot',
			direction: 'de-en',
			updatedAt: now
		});
		store.close();
	});

	it('keeps the schedule when unsuspending', async () => {
		const store = await openStore();
		await reviewCard({ scheduler, store, card, grade: 'good', now });
		const before = (await store.getRecord(card.key))!;
		await setSuspended({ store, card, suspended: true, now: now + 1 });
		await setSuspended({ store, card, suspended: false, now: now + 2 });
		const after = (await store.getRecord(card.key))!;
		expect(after.suspended).toBe(false);
		expect(after.schedule).toEqual(before.schedule);
		store.close();
	});

	it('lists the suspended cards', async () => {
		const store = await openStore();
		await setSuspended({ store, card, suspended: true, now });
		const other = { ...card, key: 'card:brot:en-de', direction: 'en-de' as const };
		expect(listSuspended(await store.listRecords(), [card, other])).toEqual([card]);
		store.close();
	});
});

describe('markWordKnown on one card', () => {
	let scheduler: Scheduler;

	beforeAll(async () => {
		scheduler = await createScheduler();
	});

	const openStore = () => openProgressStore({ name: `progress-${randomUUID()}` });

	it('schedules a new card as an Easy without logging a review', async () => {
		const store = await openStore();

		await expect(markWordKnown({ scheduler, store, card, cards: [card], now })).resolves.toEqual([
			card.key
		]);

		const record = await store.getRecord(card.key);
		expect(record).toMatchObject({ itemId: 'brot', direction: 'de-en', suspended: false });
		const schedule = parseSchedule(record?.schedule);
		expect(schedule).toMatchObject({ state: 2, reps: 1 });
		expect(schedule!.dueAt.getTime() - now).toBe(8 * 24 * 3_600_000);
		expect(await store.listReviewLog()).toEqual([]);
		store.close();
	});

	const unseen = Array.from({ length: 12 }, (_, i): FlashCard => ({
		...card,
		key: `card:w${i}:de-en`
	}));

	/** How many unseen cards are offered at `at`, given what `store` holds. */
	async function offered(store: ProgressStore, at: number) {
		const [records, log] = await Promise.all([store.listRecords(), store.listReviewLog()]);
		return buildQueue({ cards: unseen, records, log, now: at, timeZone: 'UTC' }).length;
	}

	it('leaves the whole limit on the day of the first check', async () => {
		const store = await openStore();
		const later = now + 8 * 24 * 3_600_000;
		await markWordKnown({ scheduler, store, card, cards: [card], now });

		await reviewCard({ scheduler, store, card, grade: 'good', now: later });

		expect(await offered(store, later)).toBe(10);
		store.close();
	});

	it('takes one from the limit for a new card graded the usual way', async () => {
		const store = await openStore();

		await reviewCard({ scheduler, store, card, grade: 'again', now });
		await reviewCard({ scheduler, store, card, grade: 'good', now: now + 5_000 });

		expect(await offered(store, now + 5_000)).toBe(9);
		store.close();
	});

	it('leaves a card that has been graded alone', async () => {
		const store = await openStore();
		await reviewCard({ scheduler, store, card, grade: 'good', now });
		const before = await store.getRecord(card.key);

		await expect(
			markWordKnown({ scheduler, store, card, cards: [card], now: now + 5_000 })
		).resolves.toEqual([]);

		expect(await store.getRecord(card.key)).toEqual(before);
		store.close();
	});

	it('leaves a suspended card alone', async () => {
		const store = await openStore();
		await setSuspended({ store, card, suspended: true, now });
		const before = await store.getRecord(card.key);

		await expect(
			markWordKnown({ scheduler, store, card, cards: [card], now: now + 5_000 })
		).resolves.toEqual([]);

		expect(await store.getRecord(card.key)).toEqual(before);
		store.close();
	});
});

describe('markWordKnown', () => {
	let scheduler: Scheduler;

	beforeAll(async () => {
		scheduler = await createScheduler();
	});

	const openStore = () => openProgressStore({ name: `progress-${randomUUID()}` });
	const english: FlashCard = { ...card, key: 'card:brot:en-de', direction: 'en-de' };
	const other: FlashCard = { ...card, key: 'card:milch:de-en', word: { id: 'milch' } as Word };
	const cards = [card, other, english];

	it('marks both directions of the word and no other', async () => {
		const store = await openStore();

		const keys = await markWordKnown({ scheduler, store, card: english, cards, now });

		expect(keys).toEqual([card.key, english.key]);
		expect((await store.listRecords()).map(({ key }) => key).sort()).toEqual(
			[card.key, english.key].sort()
		);
		store.close();
	});

	it('leaves a direction that has been graded out', async () => {
		const store = await openStore();
		await reviewCard({ scheduler, store, card: english, grade: 'good', now });

		const keys = await markWordKnown({ scheduler, store, card, cards, now });

		expect(keys).toEqual([card.key]);
		store.close();
	});

	it('marks neither card when the second write fails, so the delay is kept', async () => {
		const store = await openStore();
		const input = { scheduler, store, card, cards, now };
		const put = IDBObjectStore.prototype.put;
		const spy = vi
			.spyOn(IDBObjectStore.prototype, 'put')
			.mockImplementationOnce(put)
			.mockThrowOnce(new Error('put failed'));

		try {
			await expect(markWordKnown(input)).rejects.toThrow('put failed');
		} finally {
			spy.mockRestore();
		}
		expect(await store.listRecords()).toEqual([]);

		await expect(markWordKnown(input)).resolves.toEqual([card.key, english.key]);

		const dueAt = async (key: string) =>
			parseSchedule((await store.getRecord(key))?.schedule)!.dueAt.getTime();
		expect(await dueAt(english.key)).toBe(startOfNextDay(await dueAt(card.key)));
		store.close();
	});

	it('does not delay the only card it marks', async () => {
		const store = await openStore();
		await reviewCard({ scheduler, store, card, grade: 'good', now });

		const keys = await markWordKnown({ scheduler, store, card: english, cards, now });

		expect(keys).toEqual([english.key]);
		const schedule = parseSchedule((await store.getRecord(english.key))?.schedule);
		expect(schedule!.dueAt.getTime() - now).toBe(8 * 24 * 3_600_000);
		store.close();
	});

	const forms: FlashCard = { ...card, key: 'card:brot:forms', direction: 'forms' };

	it.each([
		['a meaning card marks only the meaning cards', english, [card.key, english.key]],
		['a forms card marks only itself', forms, [forms.key]]
	])('%s', async (_label, from, marked) => {
		const store = await openStore();

		const keys = await markWordKnown({
			scheduler,
			store,
			card: from,
			cards: [...cards, forms],
			now
		});

		expect(keys).toEqual(marked);
		store.close();
	});

	const word = (id: string): Word => ({
		id,
		lemma: id,
		pos: 'verb',
		gloss: id,
		example: { de: id, en: id },
		reviewed: true
	});
	const deck: Deck = { level: 'A1', topic: 't', words: [word('w0'), word('w1')] };

	it('keeps the two directions of a word apart when they come due', async () => {
		const store = await openStore();
		const all = cardsForDeck(deck);
		for (const [i, marked] of all.slice(0, 2).entries()) {
			await markWordKnown({ scheduler, store, card: marked, cards: all, now: now + i * 5_000 });
		}

		const due = buildReviewQueue({
			content: { decks: [deck], grammar: [] } as unknown as Content,
			records: await store.listRecords(),
			now: now + 10 * 24 * 3_600_000
		});

		expect(due.map(({ key }) => key)).toEqual(all.map(({ key }) => key));
		store.close();
	});

	it('gets the same next due date however late the first one was', async () => {
		const store = await openStore();
		await markWordKnown({ scheduler, store, card, cards: [card], now });
		const stored = parseSchedule((await store.getRecord(card.key))!.schedule)!;
		const delayed = { ...stored, dueAt: new Date(stored.dueAt.getTime() + 24 * 3_600_000) };
		const at = now + 10 * 24 * 3_600_000;

		const plain = await grade(scheduler, stored, 'good', at);
		const late = await grade(scheduler, delayed, 'good', at);

		expect(serialiseSchedule(late).dueAt).toBe(serialiseSchedule(plain).dueAt);
		store.close();
	});
});
