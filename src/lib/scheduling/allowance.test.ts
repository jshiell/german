import { describe, expect, it } from 'vitest';
import {
	CARDS_STEP,
	POINTS_STEP,
	extraToday,
	grantMore,
	moreAvailable,
	parseAllowance
} from '#lib/scheduling/allowance.ts';

const TZ = 'UTC';
const noon = Date.UTC(2026, 11, 12, 12);
const nextNoon = Date.UTC(2026, 11, 13, 12);

describe('extraToday', () => {
	it('is zero when nothing was granted', () => {
		expect(extraToday(null, noon, TZ)).toEqual({ cards: 0, points: 0 });
	});

	it('is the stored figures when granted today', () => {
		const stored = { day: '2026-12-12', cards: 20, points: 5 };

		expect(extraToday(stored, noon, TZ)).toEqual({ cards: 20, points: 5 });
	});

	it('is zero when the grant was on another day', () => {
		const stored = { day: '2026-12-12', cards: 20, points: 5 };

		expect(extraToday(stored, nextNoon, TZ)).toEqual({ cards: 0, points: 0 });
	});
});

describe('grantMore', () => {
	it('adds a step to today of the kind asked for and leaves the other alone', () => {
		const stored = { day: '2026-12-12', cards: 10, points: 5 };

		expect(grantMore(stored, 'cards', CARDS_STEP, noon, TZ)).toEqual({
			day: '2026-12-12',
			cards: 20,
			points: 5
		});
		expect(grantMore(stored, 'points', POINTS_STEP, noon, TZ)).toEqual({
			day: '2026-12-12',
			cards: 10,
			points: 10
		});
	});

	it('starts from zero when the stored grant is from another day or missing', () => {
		const stale = { day: '2026-12-11', cards: 30, points: 15 };

		expect(grantMore(stale, 'cards', CARDS_STEP, noon, TZ)).toEqual({
			day: '2026-12-12',
			cards: 10,
			points: 0
		});
		expect(grantMore(null, 'points', POINTS_STEP, noon, TZ)).toEqual({
			day: '2026-12-12',
			cards: 0,
			points: 5
		});
	});
});

describe('parseAllowance', () => {
	it('reads a well-formed value', () => {
		const value = { day: '2026-12-12', cards: 10, points: 0 };

		expect(parseAllowance(value)).toEqual(value);
	});

	it.each([
		['undefined', undefined],
		['a string', 'x'],
		['a missing field', { day: '2026-12-12', cards: 10 }],
		['a negative figure', { day: '2026-12-12', cards: -1, points: 0 }],
		['a fractional figure', { day: '2026-12-12', cards: 1.5, points: 0 }],
		['a non-string day', { day: 5, cards: 10, points: 0 }],
		['an unknown key', { day: '2026-12-12', cards: 10, points: 0, extra: 1 }]
	])('reads %s as nothing granted', (_name, value) => {
		expect(parseAllowance(value)).toBeNull();
	});
});

describe('moreAvailable', () => {
	const queueOf = (available: number, used: number) => (extra: number) =>
		Array.from({ length: Math.max(0, Math.min(available, used + extra) - used) });

	it('is true when one more step lengthens the queue', () => {
		expect(moreAvailable(queueOf(6, 0), 0, 3)).toBe(true);
	});

	it('is false when the limit leaves nothing new to add', () => {
		expect(moreAvailable(queueOf(0, 0), 0, CARDS_STEP)).toBe(false);
	});

	it('is false once every item is already queued', () => {
		expect(moreAvailable(queueOf(6, 0), 6, CARDS_STEP)).toBe(false);
	});
});
