import type { GrammarPoint } from '#lib/content/schema.ts';
import { pointKey } from '#lib/grammar/points.ts';
import type { ProgressStore } from '#lib/progress/store.ts';
import { reviewItem } from '#lib/scheduling/review.ts';
import type { GradeName, Scheduler } from '#lib/scheduling/scheduler.ts';

/**
 * Grades a point and saves its record and log entry together.
 * Returns when it is next due and its new review count, which picks the next sentence.
 */
export function reviewPoint(input: {
	scheduler: Scheduler;
	store: ProgressStore;
	point: GrammarPoint;
	grade: GradeName;
	now: number;
}): Promise<{ dueAt: number; reps: number }> {
	const { scheduler, store, point, grade, now } = input;
	const key = pointKey(point);
	return reviewItem({
		scheduler,
		store,
		key,
		makeRecord: (fields) => ({ key, kind: 'point', itemId: point.id, ...fields }),
		grade,
		now
	});
}
