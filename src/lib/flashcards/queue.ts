import type { FlashCard } from '#lib/flashcards/cards.ts';
import { KEY_PREFIX, type ProgressRecord, type ReviewLogEntry } from '#lib/progress/schema.ts';
import { newAllowance, queueWithin } from '#lib/scheduling/queue.ts';
import { runtimeTimeZone } from '#lib/time/day.ts';

export const NEW_CARDS_PER_DAY = 10;

export interface QueueInput {
	cards: FlashCard[];
	records: ProgressRecord[];
	log: ReviewLogEntry[];
	now: number;
	extra?: number;
	timeZone?: string;
}

/** How many new cards today still allows (`card:` log keys only). */
export function newCardAllowance(input: {
	records: ProgressRecord[];
	log: ReviewLogEntry[];
	now: number;
	extra?: number;
	timeZone: string;
}): number {
	return newAllowance({ ...input, keyPrefix: KEY_PREFIX.card, newPerDay: NEW_CARDS_PER_DAY });
}

/** Due cards by due time, then new cards in deck order up to the day's allowance. */
export function buildQueue({
	cards,
	records,
	log,
	now,
	extra,
	timeZone = runtimeTimeZone()
}: QueueInput): FlashCard[] {
	const allowance = newCardAllowance({ records, log, now, extra, timeZone });
	return queueWithin({ entries: cards, records, now, allowance });
}
