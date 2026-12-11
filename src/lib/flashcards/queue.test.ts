import { beforeAll, describe, expect, it } from 'vitest';
import type { Word } from '#lib/content/schema.ts';
import { cardsForDeck } from '#lib/flashcards/cards.ts';
import { buildQueue } from '#lib/flashcards/queue.ts';
import type { ProgressRecord } from '#lib/progress/schema.ts';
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

	it('leaves out a card that is not yet due', () => {
		const cards = deckCards(1);
		const records = [dueAt('card:w0:de-en', now + HOUR)];
		expect(keys(buildQueue({ cards, records, log: [], now, timeZone }))).toEqual(['card:w0:en-de']);
	});

	it('includes a card due exactly now', () => {
		const records = [dueAt('card:w0:de-en', now)];
		const queue = buildQueue({ cards: deckCards(1), records, log: [], now, timeZone });
		expect(keys(queue)[0]).toBe('card:w0:de-en');
	});
});
