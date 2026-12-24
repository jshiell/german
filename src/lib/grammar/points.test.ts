import { describe, expect, it } from 'vitest';
import type { Content, GrammarItem, GrammarPoint } from '#lib/content/schema.ts';
import {
	findPoint,
	itemFor,
	pointEntry,
	pointKey,
	pointsForLevel,
	storedReps
} from '#lib/grammar/points.ts';

function item(id: string): GrammarItem {
	return {
		id,
		type: 'typed',
		sentence: 'Ich ___ müde.',
		translation: 'I am tired.',
		accepted: ['bin'],
		reviewed: true
	};
}

function point(id: string, level: GrammarPoint['level'], itemCount = 1): GrammarPoint {
	return {
		id,
		level,
		title: id,
		explanation: 'x',
		reviewed: true,
		items: Array.from({ length: itemCount }, (_, i) => item(`${id}-${i}`))
	};
}

const content: Content = {
	decks: [],
	grammar: [point('sein', 'A1'), point('haben', 'A1'), point('perfekt', 'A2')],
	released: []
};

describe('pointsForLevel', () => {
	it('lists the points of one level in content order', () => {
		expect(pointsForLevel(content, 'A1').map((p) => p.id)).toEqual(['sein', 'haben']);
		expect(pointsForLevel(content, 'B1')).toEqual([]);
	});
});

describe('findPoint', () => {
	it('finds a point by id, or returns undefined', () => {
		expect(findPoint(content, 'perfekt')?.level).toBe('A2');
		expect(findPoint(content, 'nope')).toBeUndefined();
	});
});

describe('itemFor', () => {
	it.each([
		[0, 'p-0'],
		[1, 'p-1'],
		[2, 'p-2'],
		[3, 'p-0']
	])('shows items[reps mod n]: reps %i of three items', (reps, expected) => {
		expect(itemFor(point('p', 'A1', 3), reps).id).toBe(expected);
	});

	it('always shows the only item of a one-item point', () => {
		expect(itemFor(point('p', 'A1'), 5).id).toBe('p-0');
	});
});

describe('pointKey and pointEntry', () => {
	it('keys a point as point:<id>', () => {
		expect(pointKey(point('sein', 'A1'))).toBe('point:sein');
	});

	it('pairs the key with the point', () => {
		const sein = point('sein', 'A1');
		expect(pointEntry(sein)).toEqual({ key: 'point:sein', point: sein });
	});
});

describe('storedReps', () => {
	it('reads each record’s review count, 0 where the schedule cannot be read', () => {
		const schedule = {
			cardId: 'x',
			stability: 1,
			difficulty: 5,
			state: 2,
			scheduleStatus: 'review',
			dueAt: '2026-06-01T12:00:00.000Z',
			lastReviewAt: null,
			reps: 3,
			lapses: 0,
			scheduledDays: 1,
			learningStep: 0
		};
		const base = { kind: 'point', suspended: false, updatedAt: 0 } as const;

		expect(
			storedReps([
				{ ...base, key: 'point:sein', itemId: 'sein', schedule },
				{ ...base, key: 'point:haben', itemId: 'haben', schedule: {} }
			])
		).toEqual({ 'point:sein': 3, 'point:haben': 0 });
	});
});
