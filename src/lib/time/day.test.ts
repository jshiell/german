import { describe, expect, it } from 'vitest';
import {
	daysBetween,
	dayKey,
	dayLabel,
	dayTimeLabel,
	nextDayKey,
	startOfNextDay
} from '#lib/time/day.ts';

describe('dayTimeLabel', () => {
	it.each([
		['2026-06-09T12:05:00Z', 'Tue 9 Jun, 14:05'],
		['2026-06-09T22:00:00Z', 'Wed 10 Jun, 00:00']
	])('labels %s with its local day and 24-hour time', (at, expected) => {
		expect(dayTimeLabel(Date.parse(at), 'Europe/Berlin')).toBe(expected);
	});
});

describe('dayLabel', () => {
	it.each([
		['2026-06-09', 'Tue 9 Jun'],
		['2026-09-30', 'Wed 30 Sep']
	])('names %s as %s', (key, label) => {
		expect(dayLabel(key)).toBe(label);
	});
});

describe('startOfNextDay', () => {
	it.each([
		['a 23 hour day', 'Europe/Berlin', '2026-03-29T10:00:00Z', '2026-03-29T22:00:00.000Z'],
		['a 25 hour day', 'Europe/Berlin', '2026-10-25T10:00:00Z', '2026-10-25T23:00:00.000Z'],
		['an ordinary day', 'Europe/Berlin', '2026-06-10T10:00:00Z', '2026-06-10T22:00:00.000Z'],
		['UTC', 'UTC', '2026-06-10T10:00:00Z', '2026-06-11T00:00:00.000Z']
	])('finds the next local midnight: %s', (_label, timeZone, at, expected) => {
		expect(new Date(startOfNextDay(Date.parse(at), timeZone)).toISOString()).toBe(expected);
	});

	// Days that are not 24 hours long, including a 26 hour day and a day whose midnight is skipped.
	it.each([
		['Antarctica/Troll', '2026-10-25'],
		['Antarctica/Troll', '2026-03-29'],
		['America/Santiago', '2026-09-05'],
		['America/Santiago', '2026-09-06'],
		['Pacific/Apia', '2011-12-29'],
		['Europe/Berlin', '2026-03-29']
	])('is the first instant of a later day in %s around %s', (timeZone, date) => {
		const hour = 3_600_000;
		const start = Date.parse(`${date}T00:00:00Z`) - 24 * hour;
		for (let at = start; at < start + 72 * hour; at += hour) {
			const next = startOfNextDay(at, timeZone);
			expect(next).toBeGreaterThan(at);
			expect(dayKey(next, timeZone)).not.toBe(dayKey(at, timeZone));
			expect(dayKey(next - 1, timeZone)).toBe(dayKey(at, timeZone));
		}
	});
});

describe('daysBetween', () => {
	it.each([
		['2026-03-29', '2026-03-29', 0],
		['2026-03-29', '2026-03-30', 1],
		['2026-03-30', '2026-03-29', -1],
		['2026-03-01', '2026-04-01', 31],
		['2026-12-25', '2027-01-05', 11],
		['2028-02-28', '2028-03-01', 2]
	])('from %s to %s is %i days', (from, to, expected) => {
		expect(daysBetween(from, to)).toBe(expected);
	});
});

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
		expect(dayKey(Date.parse('2026-03-29T21:59:59.999Z'), 'Europe/Berlin')).toBe('2026-03-29');
		expect(dayKey(Date.parse('2026-03-29T22:00:00Z'), 'Europe/Berlin')).toBe('2026-03-30');
	});

	it('defaults to the runtime time zone', () => {
		const runtimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
		expect(dayKey(at)).toBe(dayKey(at, runtimeZone));
	});
});
