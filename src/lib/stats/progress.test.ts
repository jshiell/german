import { describe, expect, it } from 'vitest';
import type { Content, GrammarPoint, Word } from '#lib/content/schema.ts';
import type { ProgressRecord } from '#lib/progress/schema.ts';
import { levelProgress } from '#lib/stats/progress.ts';

const word = (id: string): Word => ({
	id,
	lemma: id,
	pos: 'other',
	gloss: id,
	example: { de: 'x', en: 'x' },
	reviewed: true
});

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
	decks: [
		{ level: 'A1', topic: 'food', words: [word('brot'), word('milch')] },
		{ level: 'A1', topic: 'home', words: [word('haus')] },
		{ level: 'A2', topic: 'travel', words: [word('zug')] }
	],
	grammar: [point('sein', 'A1'), point('haben', 'A1'), point('perfekt', 'A2')],
	released: []
};

const stored = (state: number) => ({
	cardId: 'x',
	stability: 1,
	difficulty: 1,
	state,
	scheduleStatus: 'review',
	dueAt: '2026-06-02T10:00:00.000Z',
	lastReviewAt: '2026-06-01T10:00:00.000Z',
	reps: 1,
	lapses: 0,
	scheduledDays: 1,
	learningStep: 0
});

const cardRecord = (
	id: string,
	direction: 'de-en' | 'en-de',
	overrides: Partial<ProgressRecord> = {}
): ProgressRecord => ({
	key: `card:${id}:${direction}`,
	kind: 'card',
	itemId: id,
	direction,
	suspended: false,
	schedule: stored(2),
	updatedAt: 0,
	...overrides
});

const pointRecord = (id: string, overrides: Partial<ProgressRecord> = {}): ProgressRecord => ({
	key: `point:${id}`,
	kind: 'point',
	itemId: id,
	suspended: false,
	schedule: stored(2),
	updatedAt: 0,
	...overrides
});

describe('levelProgress', () => {
	it('counts nothing started, out of two cards a word and every point of the level', () => {
		expect(levelProgress({ content, level: 'A1', records: [] })).toEqual({
			cards: { started: 0, total: 6, learned: 0 },
			points: { started: 0, total: 2, learned: 0 }
		});
	});

	it('counts a graded card and a graded point', () => {
		const records = [cardRecord('brot', 'de-en'), pointRecord('sein')];

		expect(levelProgress({ content, level: 'A1', records })).toEqual({
			cards: { started: 1, total: 6, learned: 0 },
			points: { started: 1, total: 2, learned: 0 }
		});
	});

	it('counts both directions of one word as two cards', () => {
		const records = [cardRecord('brot', 'de-en'), cardRecord('brot', 'en-de')];

		expect(levelProgress({ content, level: 'A1', records }).cards.started).toBe(2);
	});

	it.each([
		['a new-state schedule', { schedule: stored(0) }],
		['an unreadable schedule', { schedule: { nonsense: true } }]
	])('does not count %s', (_label, overrides) => {
		const records = [cardRecord('brot', 'de-en', overrides), pointRecord('sein', overrides)];

		const { cards, points } = levelProgress({ content, level: 'A1', records });

		expect([cards.started, points.started]).toEqual([0, 0]);
	});

	it('still counts a suspended card that was started', () => {
		const records = [cardRecord('brot', 'de-en', { suspended: true })];

		expect(levelProgress({ content, level: 'A1', records }).cards.started).toBe(1);
	});

	it.each([
		[21, 1],
		[20, 0]
	])('counts an interval of %i days as %i learned', (scheduledDays, learned) => {
		const schedule = { ...stored(2), scheduledDays };
		const records = [cardRecord('brot', 'de-en', { schedule }), pointRecord('sein', { schedule })];

		const { cards, points } = levelProgress({ content, level: 'A1', records });

		expect([cards.learned, points.learned]).toEqual([learned, learned]);
	});

	it('still counts a suspended card that was learned', () => {
		const schedule = { ...stored(2), scheduledDays: 21 };
		const records = [cardRecord('brot', 'de-en', { schedule, suspended: true })];

		expect(levelProgress({ content, level: 'A1', records }).cards.learned).toBe(1);
	});

	it('does not count an unreadable schedule as learned', () => {
		const schedule = { scheduledDays: 30 };
		const records = [cardRecord('brot', 'de-en', { schedule })];

		expect(levelProgress({ content, level: 'A1', records }).cards.learned).toBe(0);
	});

	it('ignores items of other levels', () => {
		const records = [cardRecord('zug', 'de-en'), pointRecord('perfekt')];

		expect(levelProgress({ content, level: 'A1', records })).toEqual({
			cards: { started: 0, total: 6, learned: 0 },
			points: { started: 0, total: 2, learned: 0 }
		});
	});

	it('keeps a card and a point with the same id apart', () => {
		const records = [pointRecord('brot')];

		const progress = levelProgress({ content, level: 'A1', records });

		expect([progress.cards.started, progress.points.started]).toEqual([0, 0]);
	});

	it('reports zero totals for a level with no content', () => {
		expect(levelProgress({ content, level: 'B2', records: [] })).toEqual({
			cards: { started: 0, total: 0, learned: 0 },
			points: { started: 0, total: 0, learned: 0 }
		});
	});
});
