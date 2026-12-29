import type { FlashCard } from '#lib/flashcards/cards.ts';
import { KEY_PREFIX, type ProgressRecord, type ReviewLogEntry } from '#lib/progress/schema.ts';
import { DEFAULT_LIMITS } from '#lib/scheduling/limits.ts';
import { newAllowance, queueWithin } from '#lib/scheduling/queue.ts';
import { runtimeTimeZone, startOfNextDay } from '#lib/time/day.ts';

export interface QueueInput {
	cards: FlashCard[];
	records: ProgressRecord[];
	log: ReviewLogEntry[];
	now: number;
	extra?: number;
	newPerDay?: number;
	timeZone?: string;
}

/** How many new cards today still allows (`card:` log keys only). */
export function newCardAllowance({
	newPerDay = DEFAULT_LIMITS.cards,
	...input
}: {
	records: ProgressRecord[];
	log: ReviewLogEntry[];
	now: number;
	extra?: number;
	newPerDay?: number;
	timeZone: string;
}): number {
	return newAllowance({ ...input, keyPrefix: KEY_PREFIX.card, newPerDay });
}

/** Cards due today by due time, then new cards in deck order up to the day's allowance. */
export function buildQueue({
	cards,
	records,
	log,
	now,
	extra,
	newPerDay,
	timeZone = runtimeTimeZone()
}: QueueInput): FlashCard[] {
	const allowance = newCardAllowance({ records, log, now, extra, newPerDay, timeZone });
	return queueWithin({
		entries: cards,
		records,
		dueBefore: startOfNextDay(now, timeZone),
		allowance
	});
}
