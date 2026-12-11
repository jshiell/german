import type { FlashCard } from '#lib/flashcards/cards.ts';
import type { ProgressRecord } from '#lib/progress/schema.ts';
import type { ProgressStore } from '#lib/progress/store.ts';
import { parseSchedule, serialiseSchedule } from '#lib/scheduling/schedule.ts';
import {
	grade as gradeSchedule,
	type GradeName,
	type Scheduler
} from '#lib/scheduling/scheduler.ts';

function cardRecord(
	card: FlashCard,
	fields: Pick<ProgressRecord, 'suspended' | 'schedule' | 'updatedAt'>
): ProgressRecord {
	return {
		key: card.key,
		kind: 'card',
		itemId: card.word.id,
		direction: card.direction,
		...fields
	};
}

/** Grades a card and saves its record and log entry together. Returns when it is next due. */
export async function reviewCard(input: {
	scheduler: Scheduler;
	store: ProgressStore;
	card: FlashCard;
	grade: GradeName;
	now: number;
}): Promise<{ dueAt: number }> {
	const { scheduler, store, card, grade, now } = input;
	const existing = await store.getRecord(card.key);
	const next = await gradeSchedule(scheduler, parseSchedule(existing?.schedule), grade, now);
	await store.saveReview({
		record: cardRecord(card, {
			suspended: existing?.suspended ?? false,
			schedule: serialiseSchedule(next),
			updatedAt: now
		}),
		entry: { key: card.key, at: now, grade }
	});
	return { dueAt: next.dueAt.getTime() };
}
