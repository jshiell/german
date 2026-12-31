import { describe, expect, it } from 'vitest';
import type { Deck, Word } from '#lib/content/schema.ts';
import type { ProgressRecord } from '#lib/progress/schema.ts';
import { deckNote } from '#lib/stats/notes.ts';

const word = (id: string): Word => ({
	id,
	lemma: id,
	pos: 'other',
	gloss: id,
	example: { de: 'x', en: 'x' },
	reviewed: true
});

/** Four cards: each word both ways. */
const deck: Deck = { level: 'A1', topic: 'food', words: [word('brot'), word('milch')] };
const KEYS = ['card:brot:de-en', 'card:milch:de-en', 'card:brot:en-de', 'card:milch:en-de'];

const NOW = Date.parse('2026-06-01T10:00:00Z');
const TODAY = '2026-06-01T20:00:00.000Z';
const TOMORROW = '2026-06-02T08:00:00.000Z';

function record(
	key: string,
	{ dueAt = TOMORROW, scheduledDays = 1, state = 2, suspended = false } = {}
): ProgressRecord {
	return {
		key,
		kind: 'card',
		itemId: key.split(':')[1]!,
		direction: key.endsWith('de-en') ? 'de-en' : 'en-de',
		suspended,
		schedule: {
			cardId: 'x',
			stability: 1,
			difficulty: 1,
			state,
			scheduleStatus: 'review',
			dueAt,
			lastReviewAt: '2026-05-31T10:00:00.000Z',
			reps: 1,
			lapses: 0,
			scheduledDays,
			learningStep: 0
		},
		updatedAt: 1
	};
}

const note = (records: ProgressRecord[]) => deckNote({ deck, records, now: NOW, timeZone: 'UTC' });

describe('deckNote', () => {
	it('says nothing of an untouched deck', () => {
		expect(note([])).toBeNull();
		expect(note([record(KEYS[0]!, { state: 0 })])).toBeNull();
		expect(note([{ ...record(KEYS[0]!), schedule: { nonsense: true } }])).toBeNull();
	});

	it('counts the cards started', () => {
		expect(note([record(KEYS[0]!)])).toBe('1 of 4 cards started');
	});

	it('adds the cards due today, but no new ones', () => {
		expect(note([record(KEYS[0]!, { dueAt: TODAY }), record(KEYS[1]!)])).toBe(
			'2 of 4 cards started · 1 due'
		);
	});

	it('leaves suspended cards out of every number', () => {
		const suspended = record(KEYS[1]!, { dueAt: TODAY, suspended: true });

		expect(note([record(KEYS[0]!), suspended])).toBe('1 of 3 cards started');
		expect(note([suspended])).toBeNull();
		expect(note(KEYS.map((key) => record(key, { suspended: true, scheduledDays: 30 })))).toBeNull();
	});

	it('says when every card is learned, and what is due', () => {
		const learned = KEYS.map((key) => record(key, { scheduledDays: 21 }));

		expect(note(learned)).toBe('All learned');
		expect(note([record(KEYS[0]!, { scheduledDays: 21, dueAt: TODAY }), ...learned.slice(1)])).toBe(
			'All learned · 1 due'
		);
		expect(note([...learned.slice(1), record(KEYS[0]!, { suspended: true })])).toBe('All learned');
		expect(note([record(KEYS[0]!, { scheduledDays: 20 }), ...learned.slice(1)])).toBe(
			'4 of 4 cards started'
		);
	});
});
