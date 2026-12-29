import { beforeAll, describe, expect, it } from 'vitest';
import type { Word } from '#lib/content/schema.ts';
import { cardsForDeck } from '#lib/flashcards/cards.ts';
import { buildQueue } from '#lib/flashcards/queue.ts';
import type { ProgressRecord, ReviewLogEntry } from '#lib/progress/schema.ts';
import { serialiseSchedule } from '#lib/scheduling/schedule.ts';
import { createScheduler, grade } from '#lib/scheduling/scheduler.ts';

const now = Date.parse('2026-06-01T12:00:00Z');
const HOUR = 3_600_000;
const timeZone = 'UTC';

const words = (count: number): Word[] =>
	Array.from({ length: count }, (_, index) => ({
		id: `w${index}`,
		lemma: `Wort${index}`,
		pos: 'other' as const,
		gloss: `word ${index}`,
		example: { de: 'x', en: 'x' },
		reviewed: true
	}));

const deckCards = (count: number) =>
	cardsForDeck({ level: 'A1', topic: 'food', words: words(count) });

describe('buildQueue', () => {
	let scheduled: Awaited<ReturnType<typeof grade>>;

	beforeAll(async () => {
		scheduled = await grade(await createScheduler(), null, 'good', now - 10 * HOUR);
	});

	const record = (key: string, overrides: Partial<ProgressRecord> = {}): ProgressRecord => {
		const [, itemId, direction] = key.split(':') as [string, string, 'de-en' | 'en-de'];
		return {
			key,
			kind: 'card',
			itemId,
			direction,
			suspended: false,
			schedule: {},
			updatedAt: 0,
			...overrides
		};
	};

	const dueAt = (key: string, at: number) =>
		record(key, { schedule: serialiseSchedule({ ...scheduled, dueAt: new Date(at) }) });

	const keys = (queue: { key: string }[]) => queue.map((card) => card.key);

	it('offers as many new cards as the limit it is given', () => {
		const queue = buildQueue({
			cards: deckCards(3),
			records: [],
			log: [],
			now,
			newPerDay: 2,
			timeZone
		});
		expect(keys(queue)).toEqual(['card:w0:de-en', 'card:w1:de-en']);
	});

	it('offers nothing when a lowered limit and one step stay below what today has done', () => {
		const log = Array.from({ length: 20 }, (_, i): ReviewLogEntry => ({
			key: `card:o${i}:de-en`,
			at: now - HOUR,
			grade: 'good'
		}));
		const queue = buildQueue({
			cards: deckCards(3),
			records: [],
			log,
			now,
			newPerDay: 5,
			extra: 10,
			timeZone
		});
		expect(queue).toEqual([]);
	});

	it('puts due cards first, earliest due first, then new cards in deck order', () => {
		const cards = deckCards(3);
		const records = [
			dueAt('card:w2:de-en', now - HOUR),
			dueAt('card:w0:en-de', now - 3 * HOUR),
			dueAt('card:w1:de-en', now - 2 * HOUR)
		];
		const queue = buildQueue({ cards, records, log: [], now, timeZone });
		expect(keys(queue)).toEqual([
			'card:w0:en-de',
			'card:w1:de-en',
			'card:w2:de-en',
			'card:w0:de-en',
			'card:w1:en-de',
			'card:w2:en-de'
		]);
	});

	it('offers a card due later today', () => {
		const cards = deckCards(1);
		const records = [dueAt('card:w0:de-en', now + HOUR)];
		expect(keys(buildQueue({ cards, records, log: [], now, timeZone }))).toEqual([
			'card:w0:de-en',
			'card:w0:en-de'
		]);
	});

	it('leaves out a card that is not yet due', () => {
		const cards = deckCards(1);
		const records = [dueAt('card:w0:de-en', now + 24 * HOUR)];
		expect(keys(buildQueue({ cards, records, log: [], now, timeZone }))).toEqual(['card:w0:en-de']);
	});

	it('includes a card due exactly now', () => {
		const records = [dueAt('card:w0:de-en', now)];
		const queue = buildQueue({ cards: deckCards(1), records, log: [], now, timeZone });
		expect(keys(queue)[0]).toBe('card:w0:de-en');
	});

	it('skips suspended cards, due or new', () => {
		const records = [
			{ ...dueAt('card:w0:de-en', now - HOUR), suspended: true },
			record('card:w0:en-de', { suspended: true })
		];
		const queue = buildQueue({ cards: deckCards(1), records, log: [], now, timeZone });
		expect(keys(queue)).toEqual([]);
	});

	it('queues a card with an unparseable schedule as new', () => {
		const records = [record('card:w0:de-en', { schedule: { due: '2026-01-02T00:00:00.000Z' } })];
		const queue = buildQueue({ cards: deckCards(1), records, log: [], now, timeZone });
		expect(keys(queue)).toEqual(['card:w0:de-en', 'card:w0:en-de']);
	});

	describe('the daily new-card limit', () => {
		const entry = (key: string, at: number): ReviewLogEntry => ({ key, at, grade: 'good' });
		const queued = (log: ReviewLogEntry[]) =>
			buildQueue({ cards: deckCards(6), records: [], log, now, timeZone }).length;

		it('queues at most ten new cards', () => {
			expect(queued([])).toBe(10);
		});

		it('counts cards first reviewed today', () => {
			const log = ['a', 'b', 'c', 'd'].map((id) => entry(`card:${id}:de-en`, now - HOUR));
			expect(queued(log)).toBe(6);
		});

		it('does not count a first review from yesterday', () => {
			expect(queued([entry('card:a:de-en', now - 25 * HOUR)])).toBe(10);
		});

		it('does not count a card first seen yesterday and reviewed again today', () => {
			const log = [entry('card:a:de-en', now - 25 * HOUR), entry('card:a:de-en', now - HOUR)];
			expect(queued(log)).toBe(10);
		});

		it('does not count grammar points', () => {
			expect(queued([entry('point:sein-present', now - HOUR)])).toBe(10);
		});

		it('queues extra new cards on top of the used limit', () => {
			const log = Array.from({ length: 10 }, (_, index) =>
				entry(`card:o${index}:de-en`, now - HOUR)
			);
			const queue = buildQueue({ cards: deckCards(6), records: [], log, now, extra: 4, timeZone });
			expect(keys(queue)).toHaveLength(4);
		});

		it('queues no new cards once the limit is used, but still queues due ones', () => {
			const log = Array.from({ length: 10 }, (_, index) =>
				entry(`card:o${index}:de-en`, now - HOUR)
			);
			const records = [dueAt('card:w0:de-en', now - HOUR)];
			const queue = buildQueue({ cards: deckCards(6), records, log, now, timeZone });
			expect(keys(queue)).toEqual(['card:w0:de-en']);
		});
	});
});
