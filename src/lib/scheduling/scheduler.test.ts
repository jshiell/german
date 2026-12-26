import { beforeAll, describe, expect, it } from 'vitest';
import { createScheduler, grade, type Scheduler } from '#lib/scheduling/scheduler.ts';

const now = Date.parse('2026-06-01T10:00:00Z');
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

describe('scheduler', () => {
	let scheduler: Scheduler;

	beforeAll(async () => {
		scheduler = await createScheduler();
	});

	it('schedules Good later than Again for a new card', async () => {
		const again = await grade(scheduler, null, 'again', now);
		const good = await grade(scheduler, null, 'good', now);
		expect(good.dueAt.getTime()).toBeGreaterThan(again.dueAt.getTime());
	});

	it.each([
		['again', 1 * MINUTE],
		['good', 10 * MINUTE],
		['easy', 8 * DAY]
	] as const)('uses the FSRS-6 learning steps: %s on a new card', async (name, delay) => {
		const next = await grade(scheduler, null, name, now);
		expect(next.dueAt.getTime() - now).toBe(delay);
	});

	it('graduates a learning card on a second Good', async () => {
		const first = await grade(scheduler, null, 'good', now);
		const second = await grade(scheduler, first, 'good', now + 5_000);
		expect(second.dueAt.getTime() - (now + 5_000)).toBe(2 * DAY);
	});

	it.each([
		['no grade', [], 0],
		['Good', ['good'], 1],
		['Good, Good', ['good', 'good'], 2],
		['Again, Good', ['again', 'good'], 2],
		['Good, Good, Again (a lapse)', ['good', 'good', 'again'], 3]
	] as const)('counts one rep per grade: %s', async (_label, names, reps) => {
		let schedule = null;
		let at = now;
		for (const name of names) {
			schedule = await grade(scheduler, schedule, name, at);
			at = Math.max(at, schedule.dueAt.getTime());
		}
		expect(schedule?.reps ?? 0).toBe(reps);
	});

	it.each(['again', 'hard', 'good', 'easy'] as const)(
		'takes a last review from a clock set ahead as made now: %s',
		async (name) => {
			const reviewed = await grade(scheduler, null, 'easy', now);
			const ahead = { ...reviewed, lastReviewAt: new Date(now + DAY) };
			const atNow = { ...reviewed, lastReviewAt: new Date(now) };

			const next = await grade(scheduler, ahead, name, now);

			expect(next).toEqual(await grade(scheduler, atNow, name, now));
			expect(next.lastReviewAt?.getTime()).toBe(now);
		}
	);
});
