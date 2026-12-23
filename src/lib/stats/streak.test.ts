import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReviewLogEntry } from '#lib/progress/schema.ts';
import { currentStreak } from '#lib/stats/streak.ts';

function logAt(...times: string[]): ReviewLogEntry[] {
	return times.map((time) => ({ key: 'card:essen:de-en', at: Date.parse(time), grade: 'good' }));
}

const BERLIN = 'Europe/Berlin';
const NOW = Date.parse('2026-06-10T10:00:00Z');

describe('currentStreak', () => {
	it.each([
		['an empty log', [], 0],
		['one review today', ['2026-06-10T08:00:00Z'], 1],
		['reviews today and yesterday', ['2026-06-10T08:00:00Z', '2026-06-09T08:00:00Z'], 2],
		['several reviews on one day', ['2026-06-10T07:00:00Z', '2026-06-10T08:00:00Z'], 1],
		['yesterday only (still alive)', ['2026-06-09T08:00:00Z'], 1],
		['two days ago only (a day was missed)', ['2026-06-08T08:00:00Z'], 0],
		[
			'today and three days ago (a gap resets)',
			['2026-06-10T08:00:00Z', '2026-06-07T08:00:00Z'],
			1
		],
		[
			'five days in a row ending yesterday',
			['2026-06-05', '2026-06-06', '2026-06-07', '2026-06-08', '2026-06-09'].map(
				(day) => `${day}T08:00:00Z`
			),
			5
		],
		['tomorrow only', ['2026-06-11T08:00:00Z'], 0],
		['a review later today', ['2026-06-10T20:00:00Z'], 1]
	])('%s', (_label, times, expected) => {
		expect(currentStreak(logAt(...times), NOW, BERLIN)).toBe(expected);
	});

	it('ignores entries on a later day than today', () => {
		const log = logAt('2026-06-10T08:00:00Z', '2026-06-12T08:00:00Z');

		expect(currentStreak(log, NOW, BERLIN)).toBe(1);
	});

	it('counts reviews either side of local midnight as two days', () => {
		const log = logAt('2026-06-09T21:30:00Z', '2026-06-09T22:30:00Z');

		expect(currentStreak(log, Date.parse('2026-06-10T09:00:00Z'), BERLIN)).toBe(2);
	});

	it('uses the local day, not the UTC day', () => {
		const log = logAt('2026-06-10T01:00:00Z', '2026-06-10T08:00:00Z');

		expect(currentStreak(log, Date.parse('2026-06-10T12:00:00Z'), 'America/Los_Angeles')).toBe(2);
	});

	it.each([
		['spring forward', '2026-03-28T12:00:00Z', '2026-03-29T12:00:00Z', '2026-03-30T12:00:00Z'],
		['fall back', '2026-10-24T12:00:00Z', '2026-10-25T12:00:00Z', '2026-10-26T12:00:00Z']
	])('counts a %s day as one day', (_label, first, second, third) => {
		const log = logAt(first, second, third);

		expect(currentStreak(log, Date.parse(third), BERLIN)).toBe(3);
	});

	it('is not broken by a date the zone skipped', () => {
		const log = logAt('2011-12-29T12:00:00Z', '2011-12-31T06:00:00Z');

		expect(currentStreak(log, Date.parse('2011-12-31T08:00:00Z'), 'Pacific/Apia')).toBe(2);
	});
});

describe('the runtime time zone in currentStreak', () => {
	afterEach(() => vi.restoreAllMocks());

	/** Changes the zone the runtime reports, as travelling would. */
	function runtimeZone() {
		const options = Intl.DateTimeFormat().resolvedOptions();
		const lookups = vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions');
		return (timeZone: string) => lookups.mockReturnValue({ ...options, timeZone });
	}

	it('is read again on each call', () => {
		const log = logAt('2026-06-09T23:30:00Z', '2026-06-10T00:30:00Z');
		const noon = Date.parse('2026-06-10T12:00:00Z');
		const moveTo = runtimeZone();

		moveTo('UTC');
		expect(currentStreak(log, noon)).toBe(2);
		moveTo('America/Los_Angeles');
		expect(currentStreak(log, noon)).toBe(1);
	});

	it('is looked up once', () => {
		const log = logAt('2026-06-08T08:00:00Z', '2026-06-09T08:00:00Z', '2026-06-10T08:00:00Z');
		const lookups = vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions');

		currentStreak(log, NOW);

		expect(lookups).toHaveBeenCalledTimes(1);
	});
});
