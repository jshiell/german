import { reviewCard } from '#lib/flashcards/review.ts';
import { reviewPoint } from '#lib/grammar/review.ts';
import type { ProgressStore } from '#lib/progress/store.ts';
import type { ReviewItem } from '#lib/review/queue.ts';
import type { GradeName, Scheduler } from '#lib/scheduling/scheduler.ts';

/** Grades one item of the mixed review. Returns when it is next due and its review count. */
export function reviewDueItem({
	item,
	...input
}: {
	scheduler: Scheduler;
	store: ProgressStore;
	item: ReviewItem;
	grade: GradeName;
	now: number;
}): Promise<{ dueAt: number; reps: number }> {
	return item.kind === 'card'
		? reviewCard({ card: item.card, ...input })
		: reviewPoint({ point: item.point, ...input });
}
