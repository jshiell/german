import type { FlashCard } from '#lib/flashcards/cards.ts';
import type { ProgressRecord, ReviewLogEntry } from '#lib/progress/schema.ts';
import { parseSchedule } from '#lib/scheduling/schedule.ts';

const NEW_STATE = 0;

export interface QueueInput {
	cards: FlashCard[];
	records: ProgressRecord[];
	log: ReviewLogEntry[];
	now: number;
	timeZone?: string;
}

/** Due cards by due time, then new cards in deck order. */
export function buildQueue({ cards, records, now }: QueueInput): FlashCard[] {
	const byKey = new Map(records.map((record) => [record.key, record]));
	const due: { card: FlashCard; dueAt: number }[] = [];
	const fresh: FlashCard[] = [];
	for (const card of cards) {
		const schedule = parseSchedule(byKey.get(card.key)?.schedule);
		if (schedule === null || schedule.state === NEW_STATE) fresh.push(card);
		else if (schedule.dueAt.getTime() <= now) due.push({ card, dueAt: schedule.dueAt.getTime() });
	}
	due.sort((a, b) => a.dueAt - b.dueAt);
	return [...due.map((entry) => entry.card), ...fresh];
}
