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

/** Suspends or unsuspends a card. A card with no record gets a new-card one. */
export async function setSuspended(input: {
	store: ProgressStore;
	card: FlashCard;
	suspended: boolean;
	now: number;
}): Promise<void> {
	const { store, card, suspended, now } = input;
	const existing = await store.getRecord(card.key);
	await store.putRecord(
		cardRecord(card, { suspended, schedule: existing?.schedule ?? {}, updatedAt: now })
	);
}

export function listSuspended(records: ProgressRecord[], cards: FlashCard[]): FlashCard[] {
	const suspended = new Set(records.filter((record) => record.suspended).map((r) => r.key));
	return cards.filter((card) => suspended.has(card.key));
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
