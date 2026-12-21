import { z } from 'zod';
import type { Schedule } from '#lib/scheduling/scheduler.ts';

const StoredScheduleSchema = z.looseObject({
	cardId: z.union([z.string(), z.number()]),
	stability: z.number(),
	difficulty: z.number(),
	state: z.number().int().min(0).max(3),
	scheduleStatus: z.string(),
	dueAt: z.iso.datetime(),
	lastReviewAt: z.iso.datetime().nullable(),
	reps: z.number(),
	lapses: z.number(),
	scheduledDays: z.number(),
	learningStep: z.number()
});

/** The JSON form kept in `ProgressRecord.schedule`: dates as ISO strings. */
export function serialiseSchedule(schedule: Schedule): Record<string, z.core.util.JSONType> {
	return JSON.parse(
		JSON.stringify({
			...schedule,
			dueAt: schedule.dueAt.toISOString(),
			lastReviewAt: schedule.lastReviewAt?.toISOString() ?? null
		})
	);
}

/**
 * How many records hold a schedule that is present but cannot be read. An empty schedule is
 * absent (a suspended card never reviewed), not unreadable.
 */
export function unreadableScheduleCount(records: { schedule: unknown }[]): number {
	return records.filter(
		({ schedule }) =>
			Object.keys(schedule as Record<string, unknown>).length > 0 &&
			parseSchedule(schedule) === null
	).length;
}

/** Returns `null` for anything that is not a stored schedule: that card is new. */
export function parseSchedule(value: unknown): Schedule | null {
	const parsed = StoredScheduleSchema.safeParse(value);
	if (!parsed.success) return null;
	const { dueAt, lastReviewAt, ...rest } = parsed.data;
	return {
		...rest,
		dueAt: new Date(dueAt),
		lastReviewAt: lastReviewAt === null ? null : new Date(lastReviewAt)
	} as unknown as Schedule;
}
