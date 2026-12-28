import { describe, expect, it } from 'vitest';
import type { Content, GrammarItem, GrammarPoint } from '#lib/content/schema.ts';
import {
	findPoint,
	itemFor,
	optionShift,
	pointEntry,
	pointKey,
	pointsForLevel,
	storedReps
} from '#lib/grammar/points.ts';
import { choiceOptions } from '#lib/grammar/options.ts';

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

/** A point of `n` choice items, each with `m` options, `right` among them. */
function choicePoint(n: number, m: number): GrammarPoint {
	return {
		...point('p', 'A1'),
		items: Array.from({ length: n }, (_, i) => ({
			id: `p-${i}`,
			type: 'choice' as const,
			sentence: 'Du ___ mein Freund.',
			translation: 'You are my friend.',
			accepted: ['right'],
			distractors: Array.from({ length: m - 1 }, (_, d) => `wrong-${d}`),
			reviewed: true
		}))
	};
}

/** Where each item had its right answer over `n * m` reviews: the positions used, by item id. */
function rightPositions(n: number, m: number): number[] {
	const sein = choicePoint(n, m);
	const seen = new Map<string, Set<number>>();
	for (let reps = 0; reps < n * m; reps++) {
		const shown = itemFor(sein, reps);
		if (shown.type !== 'choice') throw new Error('expected a choice item');
		const positions = seen.get(shown.id) ?? new Set();
		positions.add(choiceOptions(shown, optionShift(sein, reps)).indexOf('right'));
		seen.set(shown.id, positions);
	}
	return [...seen.values()].map((positions) => positions.size);
}

describe('optionShift', () => {
	it('is the place of the item in the point plus the times the point has been gone through', () => {
		const three = point('p', 'A1', 3);
		expect([0, 1, 2, 3, 4, 5, 6].map((reps) => optionShift(three, reps))).toEqual([
			0, 1, 2, 1, 2, 3, 2
		]);
	});

	const sizes = Array.from({ length: 10 }, (_, i) => i + 1).flatMap((n) =>
		[2, 3, 4, 5].map((m) => [n, m] as const)
	);

	it.each(sizes)('puts the right answer of each of %i items in all %i positions', (n, m) => {
		expect(rightPositions(n, m)).toEqual(Array(n).fill(m));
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
