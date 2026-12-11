import { describe, expect, it } from 'vitest';
import { dayKey, nextDayKey } from '#lib/time/day.ts';

describe('nextDayKey', () => {
	it.each([
		['2026-03-29', '2026-03-30'],
		['2026-01-31', '2026-02-01'],
		['2026-12-31', '2027-01-01'],
		['2028-02-28', '2028-02-29'],
		['2028-02-29', '2028-03-01'],
		['2026-02-28', '2026-03-01']
	])('%s is followed by %s', (key, expected) => {
		expect(nextDayKey(key)).toBe(expected);
	});
});

describe('dayKey', () => {
	const at = Date.parse('2026-03-29T22:30:00Z');

	it.each([
		['UTC', '2026-03-29'],
		['Europe/Berlin', '2026-03-30'],
		['Pacific/Auckland', '2026-03-30']
	])('gives the local date in %s', (timeZone, expected) => {
		expect(dayKey(at, timeZone)).toBe(expected);
	});

	it('changes at local midnight', () => {
		expect(dayKey(Date.parse('2026-03-29T21:59:59Z'), 'Europe/Berlin')).toBe('2026-03-29');
		expect(dayKey(Date.parse('2026-03-29T22:00:00Z'), 'Europe/Berlin')).toBe('2026-03-30');
	});

	it('defaults to the runtime time zone', () => {
		const runtimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
		expect(dayKey(at)).toBe(dayKey(at, runtimeZone));
	});
});
