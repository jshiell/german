import { describe, expect, it } from 'vitest';
import type { Content, Deck, GrammarPoint, Word } from '#lib/content/schema.ts';
import type { ProgressRecord } from '#lib/progress/schema.ts';
import { buildReviewQueue } from '#lib/review/queue.ts';

const now = Date.parse('2026-06-01T12:00:00Z');
const HOUR = 3_600_000;

const word = (id: string): Word => ({
	id,
	lemma: id,
	pos: 'other',
	gloss: id,
	example: { de: 'x', en: 'x' },
	reviewed: true
});

const deck = (level: Deck['level'], id: string): Deck => ({ level, topic: id, words: [word(id)] });

const point = (id: string, level: GrammarPoint['level']): GrammarPoint => ({
	id,
	level,
	title: id,
	explanation: 'x',
	reviewed: true,
	items: [
		{
			id: `${id}-1`,
			type: 'typed',
			sentence: 'Ich ___ müde.',
			translation: 'I am tired.',
			accepted: ['bin'],
			reviewed: true
		}
	]
});

const content: Content = {
	decks: [deck('A1', 'brot'), deck('B2', 'zuerst')],
	grammar: [point('sein', 'A2')],
	released: []
};

/** A reviewed item due `hours` from `now`. */
function record(key: string, hours: number, suspended = false): ProgressRecord {
	const [kind, itemId, direction] = key.split(':') as ['card' | 'point', string, 'de-en'?];
	return {
		key,
		kind,
		itemId,
		...(direction ? { direction } : {}),
		suspended,
		schedule: {
			cardId: key,
			stability: 1,
			difficulty: 5,
			state: 2,
			scheduleStatus: 'review',
			dueAt: new Date(now + hours * HOUR).toISOString(),
			lastReviewAt: null,
			reps: 1,
			lapses: 0,
			scheduledDays: 1,
			learningStep: 0
		},
		updatedAt: now
	};
}

const keys = (records: ProgressRecord[]) =>
	buildReviewQueue({ content, records, now, timeZone: 'UTC' }).map(({ key }) => key);

describe('buildReviewQueue', () => {
	it('returns due cards and points from every level, earliest first', () => {
		const records = [
			record('card:brot:de-en', -1),
			record('card:zuerst:en-de', -3),
			record('point:sein', -2)
		];

		expect(keys(records)).toEqual(['card:zuerst:en-de', 'point:sein', 'card:brot:de-en']);
		expect(buildReviewQueue({ content, records, now }).map(({ kind }) => kind)).toEqual([
			'card',
			'point',
			'card'
		]);
	});

	it('guard: leaves out new, suspended and not-yet-due items', () => {
		const records = [
			record('card:brot:de-en', -1, true),
			record('card:zuerst:de-en', 24),
			record('point:sein', -1)
		];

		expect(keys(records)).toEqual(['point:sein']);
	});

	it('returns an item due later today', () => {
		expect(keys([record('card:zuerst:de-en', 1)])).toEqual(['card:zuerst:de-en']);
	});
});
