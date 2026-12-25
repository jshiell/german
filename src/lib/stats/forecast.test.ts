import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Content } from '#lib/content/schema.ts';
import type { ProgressRecord } from '#lib/progress/schema.ts';
import { reviewForecast } from '#lib/stats/forecast.ts';

const content: Content = {
	decks: [
		{
			level: 'B1',
			topic: 'food',
			words: [
				{
					id: 'brot',
					lemma: 'brot',
					pos: 'other',
					gloss: 'bread',
					example: { de: 'x', en: 'x' },
					reviewed: true
				}
			]
		}
	],
	grammar: [
		{
			id: 'sein',
			level: 'A1',
			title: 'sein',
			explanation: 'x',
			reviewed: true,
			items: [
				{
					id: 'sein-1',
					type: 'typed',
					sentence: 'Ich ___ müde.',
					translation: 'I am tired.',
					accepted: ['bin'],
					reviewed: true
				}
			]
		}
	],
	released: []
};

const record = (
	key: string,
	dueAt: string,
	overrides: { suspended?: boolean; state?: number } = {}
): ProgressRecord => ({
	key,
	kind: key.startsWith('card:') ? 'card' : 'point',
	itemId: key.split(':')[1]!,
	suspended: overrides.suspended ?? false,
	schedule: {
		cardId: 'x',
		stability: 1,
		difficulty: 1,
		state: overrides.state ?? 2,
		scheduleStatus: 'review',
		dueAt,
		lastReviewAt: '2026-05-01T10:00:00.000Z',
		reps: 1,
		lapses: 0,
		scheduledDays: 1,
		learningStep: 0
	},
	updatedAt: 0
});

const now = Date.parse('2026-06-01T12:00:00Z');

const forecast = (records: ProgressRecord[], timeZone = 'UTC') =>
	reviewForecast({ content, records, now, timeZone });

const counts = (records: ProgressRecord[], timeZone?: string) =>
	forecast(records, timeZone).days.map(({ count }) => count);

const nothing = [0, 0, 0, 0, 0, 0, 0];

describe('reviewForecast', () => {
	afterEach(() => vi.restoreAllMocks());

	it('names the seven days from tomorrow, each with nothing due', () => {
		expect(forecast([])).toEqual({
			laterToday: 0,
			days: [
				'2026-06-02',
				'2026-06-03',
				'2026-06-04',
				'2026-06-05',
				'2026-06-06',
				'2026-06-07',
				'2026-06-08'
			].map((day) => ({ day, count: 0 }))
		});
	});

	it('counts a card and a point due tomorrow together', () => {
		const records = [
			record('card:brot:de-en', '2026-06-02T09:00:00.000Z'),
			record('point:sein', '2026-06-02T18:00:00.000Z')
		];

		expect(counts(records)).toEqual([2, 0, 0, 0, 0, 0, 0]);
	});

	it('takes in the seventh day and not the eighth', () => {
		const records = [
			record('card:brot:de-en', '2026-06-08T23:59:00.000Z'),
			record('card:brot:en-de', '2026-06-09T00:00:00.000Z')
		];

		expect(counts(records)).toEqual([0, 0, 0, 0, 0, 0, 1]);
	});

	it('counts what falls due later today apart from the days', () => {
		const records = [record('card:brot:de-en', '2026-06-01T18:00:00.000Z')];

		expect(forecast(records).laterToday).toBe(1);
		expect(counts(records)).toEqual(nothing);
	});

	it.each([
		['due this instant', '2026-06-01T12:00:00.000Z'],
		['due earlier today', '2026-06-01T08:00:00.000Z'],
		['overdue from last week', '2026-05-25T08:00:00.000Z']
	])('leaves out what is %s', (_label, dueAt) => {
		const records = [record('card:brot:de-en', dueAt)];

		expect([forecast(records).laterToday, ...counts(records)]).toEqual([0, ...nothing]);
	});

	it.each([
		[
			'a suspended record',
			record('card:brot:de-en', '2026-06-02T09:00:00.000Z', { suspended: true })
		],
		['a new schedule', record('card:brot:de-en', '2026-06-02T09:00:00.000Z', { state: 0 })],
		['an item not in the content', record('card:gone:de-en', '2026-06-02T09:00:00.000Z')]
	])('leaves out %s', (_label, left) => {
		expect([forecast([left]).laterToday, ...counts([left])]).toEqual([0, ...nothing]);
	});

	it.each([
		['UTC', [0, 1, 0, 0, 0, 0, 0]],
		['Europe/Berlin', [0, 0, 1, 0, 0, 0, 0]]
	])('puts an instant near midnight on the local date in %s', (timeZone, expected) => {
		const records = [record('card:brot:de-en', '2026-06-03T23:00:00.000Z')];

		expect(counts(records, timeZone)).toEqual(expected);
	});

	it('looks the runtime zone up once', () => {
		const records = [
			record('card:brot:de-en', '2026-06-02T09:00:00.000Z'),
			record('point:sein', '2026-06-03T09:00:00.000Z')
		];
		const lookups = vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions');

		reviewForecast({ content, records, now });

		expect(lookups).toHaveBeenCalledTimes(1);
	});
});
