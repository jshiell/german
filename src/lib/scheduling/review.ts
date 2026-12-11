import type { ProgressRecord } from '#lib/progress/schema.ts';
import type { ProgressStore } from '#lib/progress/store.ts';
import { parseSchedule, serialiseSchedule } from '#lib/scheduling/schedule.ts';
import {
	grade as gradeSchedule,
	type GradeName,
	type Scheduler
} from '#lib/scheduling/scheduler.ts';

export type RecordFields = Pick<ProgressRecord, 'suspended' | 'schedule' | 'updatedAt'>;

/**
 * Grades the item stored under `key` and saves its record and log entry together.
 * `makeRecord` adds the identity fields (kind, itemId, direction) to the new state.
 * Returns when the item is next due and how many times it has now been reviewed.
 */
export async function reviewItem(input: {
	scheduler: Scheduler;
	store: ProgressStore;
	key: string;
	makeRecord: (fields: RecordFields) => ProgressRecord;
	grade: GradeName;
	now: number;
}): Promise<{ dueAt: number; reps: number }> {
	const { scheduler, store, key, makeRecord, grade, now } = input;
	const existing = await store.getRecord(key);
	const next = await gradeSchedule(scheduler, parseSchedule(existing?.schedule), grade, now);
	await store.saveReview({
		record: makeRecord({
			suspended: existing?.suspended ?? false,
			schedule: serialiseSchedule(next),
			updatedAt: now
		}),
		entry: { key, at: now, grade }
	});
	return { dueAt: next.dueAt.getTime(), reps: next.reps };
}
