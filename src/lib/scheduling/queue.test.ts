import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ProgressRecord, ReviewLogEntry } from '#lib/progress/schema.ts';
import { buildKeyedQueue } from '#lib/scheduling/queue.ts';

const now = Date.parse('2026-06-01T12:00:00Z');

describe('the runtime time zone in buildKeyedQueue', () => {
	afterEach(() => vi.restoreAllMocks());

	it('is looked up once', () => {
		const log: ReviewLogEntry[] = ['card:a', 'card:b', 'card:c'].map((key) => ({
			key,
			at: now,
			grade: 'good'
		}));
		const lookups = vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions');

		buildKeyedQueue({ entries: [], records: [], log, now, keyPrefix: 'card:', newPerDay: 10 });

		expect(lookups).toHaveBeenCalledTimes(1);
	});
});

/** A record whose schedule says it has been reviewed `reps` times. */
const reviewed = (key: string, reps: number): ProgressRecord => ({
	key,
	kind: 'card',
	itemId: key,
	direction: 'de-en',
	suspended: false,
	schedule: {
		cardId: 'x',
		stability: 1,
		difficulty: 1,
		state: 2,
		scheduleStatus: 'review',
		dueAt: '2026-06-09T12:00:00.000Z',
		lastReviewAt: '2026-06-01T12:00:00.000Z',
		reps,
		lapses: 0,
		scheduledDays: 8,
		learningStep: 0
	},
	updatedAt: now
});

describe('the new-item allowance', () => {
	const offered = (reps: number) =>
		buildKeyedQueue({
			entries: [{ key: 'card:b:de-en' }],
			records: [reviewed('card:a:de-en', reps)],
			log: [{ key: 'card:a:de-en', at: now, grade: 'good' }],
			now,
			keyPrefix: 'card:',
			newPerDay: 1,
			timeZone: 'UTC'
		});

	it('ignores an item that was scheduled once without a log entry', () => {
		expect(offered(2)).toEqual([{ key: 'card:b:de-en' }]);
	});

	it('counts an item whose reviews are all logged', () => {
		expect(offered(1)).toEqual([]);
	});
});

describe('what is due today', () => {
	const offered = (dueAt: string) =>
		buildKeyedQueue({
			entries: [{ key: 'card:a:de-en' }],
			records: [
				{
					...reviewed('card:a:de-en', 1),
					schedule: { ...(reviewed('card:a:de-en', 1).schedule as object), dueAt }
				}
			],
			log: [],
			now,
			keyPrefix: 'card:',
			newPerDay: 0,
			timeZone: 'Europe/Berlin'
		});

	it('includes an item due later the same local day', () => {
		// 23:59 in Berlin, the same day as `now`.
		expect(offered('2026-06-01T21:59:00.000Z')).toEqual([{ key: 'card:a:de-en' }]);
	});

	it('leaves out an item due at the next local midnight', () => {
		expect(offered('2026-06-01T22:00:00.000Z')).toEqual([]);
	});
});
