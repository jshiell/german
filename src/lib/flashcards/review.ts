import type { FlashCard } from '#lib/flashcards/cards.ts';
import type { ProgressRecord } from '#lib/progress/schema.ts';
import type { ProgressStore } from '#lib/progress/store.ts';
import { startOfNextDay } from '#lib/time/day.ts';
import { isNewSchedule } from '#lib/scheduling/queue.ts';
import { reviewItem } from '#lib/scheduling/review.ts';
import { serialiseSchedule } from '#lib/scheduling/schedule.ts';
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

/** Grades a card and saves its record and log entry together. Returns what `reviewItem` does. */
export function reviewCard(input: {
	scheduler: Scheduler;
	store: ProgressStore;
	card: FlashCard;
	grade: GradeName;
	now: number;
}): Promise<{ dueAt: number; reps: number }> {
	const { scheduler, store, card, grade, now } = input;
	return reviewItem({
		scheduler,
		store,
		key: card.key,
		makeRecord: (fields) => cardRecord(card, fields),
		grade,
		now
	});
}

/** The record that marks a card known, or nothing for one that is suspended or no longer new. */
async function knownRecord(input: {
	scheduler: Scheduler;
	store: ProgressStore;
	card: FlashCard;
	now: number;
	/** Makes it due from the start of the following day, to keep it apart from its sibling. */
	delayToNextDay: boolean;
}): Promise<ProgressRecord | undefined> {
	const { scheduler, store, card, now, delayToNextDay } = input;
	const existing = await store.getRecord(card.key);
	if (existing?.suspended || !isNewSchedule(existing?.schedule)) return undefined;
	const next = await gradeSchedule(scheduler, null, 'easy', now);
	const dueAt = delayToNextDay ? new Date(startOfNextDay(next.dueAt.getTime())) : next.dueAt;
	const schedule = serialiseSchedule({ ...next, dueAt });
	return cardRecord(card, { suspended: false, schedule, updatedAt: now });
}

/** Whether knowing one card says the other is known: the meaning cards do, the forms card does not. */
function testSameThing(a: FlashCard, b: FlashCard): boolean {
	return a.word.id === b.word.id && (a.direction === 'forms') === (b.direction === 'forms');
}

/**
 * Schedules each card of `card`'s word that tests the same thing and is still new as an Easy, with
 * no log entry, so it does not use the day's new-card limit. They are written together. The second
 * one marked is due a day later, so neither check gives away the other. Returns the keys it marked.
 */
export async function markWordKnown(input: {
	scheduler: Scheduler;
	store: ProgressStore;
	card: FlashCard;
	cards: FlashCard[];
	now: number;
}): Promise<string[]> {
	const { scheduler, store, card, cards, now } = input;
	const marked: ProgressRecord[] = [];
	for (const sibling of cards.filter((other) => testSameThing(card, other))) {
		const delayToNextDay = marked.length > 0;
		const record = await knownRecord({ scheduler, store, card: sibling, now, delayToNextDay });
		if (record) marked.push(record);
	}
	await store.putRecords(marked);
	return marked.map((record) => record.key);
}
