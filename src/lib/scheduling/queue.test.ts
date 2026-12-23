import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReviewLogEntry } from '#lib/progress/schema.ts';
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
