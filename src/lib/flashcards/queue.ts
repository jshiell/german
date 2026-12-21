import type { FlashCard } from '#lib/flashcards/cards.ts';
import { KEY_PREFIX, type ProgressRecord, type ReviewLogEntry } from '#lib/progress/schema.ts';
import { buildKeyedQueue } from '#lib/scheduling/queue.ts';

export const NEW_CARDS_PER_DAY = 10;

export interface QueueInput {
	cards: FlashCard[];
	records: ProgressRecord[];
	log: ReviewLogEntry[];
	now: number;
	extra?: number;
	timeZone?: string;
}

/** Due cards by due time, then new cards in deck order up to the day's allowance (`card:` log keys only). */
export function buildQueue({ cards, records, log, now, extra, timeZone }: QueueInput): FlashCard[] {
	return buildKeyedQueue({
		entries: cards,
		records,
		log,
		now,
		keyPrefix: KEY_PREFIX.card,
		newPerDay: NEW_CARDS_PER_DAY,
		extra,
		timeZone
	});
}
