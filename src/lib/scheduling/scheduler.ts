import { DefaultScheduler, Rating, type Grade } from 'ts-fsrs';

export type GradeName = 'again' | 'hard' | 'good' | 'easy';
export type Scheduler = Awaited<ReturnType<typeof DefaultScheduler>>;
/**
 * The library types `review` for the FSRS-7 card (and returns a union) even when the scheduler is pinned to FSRS-6,
 * whose cards have no `stabilityFast`. Runtime behaviour is FSRS-6 (see the scheduler tests).
 */
export type Schedule = ReturnType<Scheduler['newCard']>;

const ratings: Record<GradeName, Grade> = {
	again: Rating.Again,
	hard: Rating.Hard,
	good: Rating.Good,
	easy: Rating.Easy
};

export function createScheduler(): Promise<Scheduler> {
	return DefaultScheduler({ version: 'FSRS-6' });
}

/** Grades a card; `null` means a new card. */
export async function grade(
	scheduler: Scheduler,
	schedule: Schedule | null,
	gradeName: GradeName,
	now: number
): Promise<Schedule> {
	const at = new Date(now);
	// A review dated after `now` comes from a clock set ahead, perhaps another device's. The
	// library refuses one dated on a later day, so it is taken as made at `now`.
	const card =
		schedule === null
			? scheduler.newCard({ now: at })
			: schedule.lastReviewAt && schedule.lastReviewAt > at
				? { ...schedule, lastReviewAt: at }
				: schedule;
	const result = await scheduler.review({
		card: card as never,
		grade: ratings[gradeName],
		now: at
	});
	return result.card as unknown as Schedule;
}
