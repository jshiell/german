import { beforeAll, describe, expect, it } from 'vitest';
import type { GrammarPoint } from '#lib/content/schema.ts';
import { buildPointQueue } from '#lib/grammar/queue.ts';
import type { ProgressRecord, ReviewLogEntry } from '#lib/progress/schema.ts';
import { DEFAULT_LIMITS } from '#lib/scheduling/limits.ts';
import { serialiseSchedule } from '#lib/scheduling/schedule.ts';
import { createScheduler, grade } from '#lib/scheduling/scheduler.ts';

const now = Date.parse('2026-06-01T12:00:00Z');
const HOUR = 3_600_000;
const timeZone = 'UTC';

const points = (count: number): GrammarPoint[] =>
	Array.from({ length: count }, (_, index) => ({
		id: `p${index}`,
		level: 'A1' as const,
		title: `Point ${index}`,
		explanation: 'x',
		reviewed: true,
		items: [
			{
				id: `p${index}-a`,
				type: 'typed' as const,
				sentence: 'Ich ___ müde.',
				translation: 'I am tired.',
				accepted: ['bin'],
				reviewed: true
			}
		]
	}));

describe('buildPointQueue', () => {
	let scheduled: Awaited<ReturnType<typeof grade>>;

	beforeAll(async () => {
		scheduled = await grade(await createScheduler(), null, 'good', now - 10 * HOUR);
	});

	const record = (id: string, overrides: Partial<ProgressRecord> = {}): ProgressRecord => ({
		key: `point:${id}`,
		kind: 'point',
		itemId: id,
		suspended: false,
		schedule: {},
		updatedAt: 0,
		...overrides
	});

	const dueAt = (id: string, at: number) =>
		record(id, { schedule: serialiseSchedule({ ...scheduled, dueAt: new Date(at) }) });

	const review = (key: string, at: number): ReviewLogEntry => ({ key, at, grade: 'good' });

	const ids = (queue: { point: GrammarPoint }[]) => queue.map((entry) => entry.point.id);

	it('allows five new points a day', () => {
		expect(DEFAULT_LIMITS.points).toBe(5);
		const queue = buildPointQueue({ points: points(7), records: [], log: [], now, timeZone });
		expect(ids(queue)).toEqual(['p0', 'p1', 'p2', 'p3', 'p4']);
	});

	it('offers as many new points as the limit it is given', () => {
		const queue = buildPointQueue({
			points: points(7),
			records: [],
			log: [],
			now,
			newPerDay: 2,
			timeZone
		});
		expect(ids(queue)).toEqual(['p0', 'p1']);
	});

	it('allows extra new points on top of the used allowance', () => {
		const log = Array.from({ length: 5 }, (_, i) => review(`point:o${i}`, now - HOUR));
		const queue = buildPointQueue({ points: points(7), records: [], log, now, extra: 3, timeZone });
		expect(ids(queue)).toEqual(['p0', 'p1', 'p2']);
	});

	it('keys each entry as point:<id>', () => {
		const [first] = buildPointQueue({ points: points(1), records: [], log: [], now, timeZone });
		expect(first?.key).toBe('point:p0');
	});

	it('counts points first reviewed today against the allowance', () => {
		const log = [review('point:p9', now - HOUR), review('point:p8', now - 2 * HOUR)];
		const queue = buildPointQueue({ points: points(7), records: [], log, now, timeZone });
		expect(ids(queue)).toEqual(['p0', 'p1', 'p2']);
	});

	it('ignores card reviews when counting the allowance', () => {
		const log = Array.from({ length: 10 }, (_, i) => review(`card:w${i}:de-en`, now - HOUR));
		const queue = buildPointQueue({ points: points(7), records: [], log, now, timeZone });
		expect(ids(queue)).toHaveLength(5);
	});

	it('puts due points first, earliest due first, before new ones (guard: shared queue)', () => {
		const records = [dueAt('p2', now - HOUR), dueAt('p1', now - 3 * HOUR)];
		const queue = buildPointQueue({ points: points(4), records, log: [], now, timeZone });
		expect(ids(queue)).toEqual(['p1', 'p2', 'p0', 'p3']);
	});

	it('treats an unreadable schedule as new (guard: shared queue)', () => {
		const records = [record('p0', { schedule: { junk: true } })];
		const queue = buildPointQueue({ points: points(1), records, log: [], now, timeZone });
		expect(ids(queue)).toEqual(['p0']);
	});
});
