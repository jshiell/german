import 'fake-indexeddb/auto';
import { randomUUID } from 'node:crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import { openProgressStore } from '#lib/progress/idb-store.ts';
import { cardRecord } from '#lib/progress/store.contract.ts';
import {
	parseSchedule,
	serialiseSchedule,
	unreadableScheduleCount
} from '#lib/scheduling/schedule.ts';
import { createScheduler, grade, type Scheduler } from '#lib/scheduling/scheduler.ts';

const now = Date.parse('2026-06-01T10:00:00Z');

describe('schedule storage', () => {
	let scheduler: Scheduler;

	beforeAll(async () => {
		scheduler = await createScheduler();
	});

	it('survives JSON text and grades again', async () => {
		const graded = await grade(scheduler, null, 'good', now);
		const text = JSON.stringify(serialiseSchedule(graded));
		const parsed = parseSchedule(JSON.parse(text));
		expect(parsed).not.toBeNull();
		expect(parsed!.dueAt.getTime()).toBe(graded.dueAt.getTime());
		expect(parsed!.state).toBe(graded.state);
		const next = await grade(scheduler, parsed, 'good', now + 5_000);
		expect(next.dueAt.getTime()).toBeGreaterThan(now);
	});

	it.each([
		['undefined', undefined],
		['an empty object', {}],
		['a bad date', { dueAt: 'x' }],
		['the import fixture shape', { due: '2026-01-02T00:00:00.000Z' }]
	])('treats %s as a new card', (_name, value) => {
		expect(parseSchedule(value)).toBeNull();
	});

	it('tolerates unknown keys', async () => {
		const graded = await grade(scheduler, null, 'good', now);
		const parsed = parseSchedule({ ...serialiseSchedule(graded), futureField: 1 });
		expect(parsed).not.toBeNull();
	});

	it('survives a round trip through the store', async () => {
		const graded = await grade(scheduler, null, 'easy', now);
		const store = await openProgressStore({ name: `progress-${randomUUID()}` });
		const record = cardRecord('essen', { schedule: serialiseSchedule(graded) });
		await store.putRecord(record);
		const read = await store.getRecord(record.key);
		store.close();
		expect(parseSchedule(read?.schedule)?.dueAt.getTime()).toBe(graded.dueAt.getTime());
	});
});

describe('unreadableScheduleCount', () => {
	const unreadable = { schedule: { nonsense: true } };

	it('counts an empty schedule as absent, suspended or not', () => {
		const suspended = { schedule: {}, suspended: true };
		expect(unreadableScheduleCount([{ schedule: {} }, suspended])).toBe(0);
	});

	it('does not count a readable schedule', async () => {
		const scheduler = await createScheduler();
		const graded = await grade(scheduler, null, 'good', now);

		expect(unreadableScheduleCount([{ schedule: serialiseSchedule(graded) }])).toBe(0);
	});

	it.each([
		['an unknown shape', unreadable],
		['the import fixture shape', { schedule: { due: '2026-01-02T00:00:00.000Z' } }]
	])('counts %s', (_name, record) => {
		expect(unreadableScheduleCount([record])).toBe(1);
	});

	it('counts only the unreadable ones in a mixed list', () => {
		expect(unreadableScheduleCount([{ schedule: {} }, unreadable, unreadable])).toBe(2);
	});
});
