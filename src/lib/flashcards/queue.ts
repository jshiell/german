import type { FlashCard } from '#lib/flashcards/cards.ts';
import type { ProgressRecord, ReviewLogEntry } from '#lib/progress/schema.ts';
import { parseSchedule } from '#lib/scheduling/schedule.ts';
import { dayKey } from '#lib/time/day.ts';

export const NEW_CARDS_PER_DAY = 10;

const NEW_STATE = 0;

export interface QueueInput {
	cards: FlashCard[];
	records: ProgressRecord[];
	log: ReviewLogEntry[];
	now: number;
	timeZone?: string;
}

/** Cards whose earliest review is today; grammar points do not use the card allowance. */
function newCardsToday(log: ReviewLogEntry[], now: number, timeZone?: string): number {
	const firstReview = new Map<string, number>();
	for (const { key, at } of log) {
		if (!key.startsWith('card:')) continue;
		const earliest = firstReview.get(key);
		if (earliest === undefined || at < earliest) firstReview.set(key, at);
	}
	const today = dayKey(now, timeZone);
	return [...firstReview.values()].filter((at) => dayKey(at, timeZone) === today).length;
}

/** Due cards by due time, then new cards in deck order up to the day's allowance. */
export function buildQueue({ cards, records, log, now, timeZone }: QueueInput): FlashCard[] {
	const byKey = new Map(records.map((record) => [record.key, record]));
	const due: { card: FlashCard; dueAt: number }[] = [];
	const fresh: FlashCard[] = [];
	for (const card of cards) {
		const record = byKey.get(card.key);
		if (record?.suspended) continue;
		const schedule = parseSchedule(record?.schedule);
		if (schedule === null || schedule.state === NEW_STATE) fresh.push(card);
		else if (schedule.dueAt.getTime() <= now) due.push({ card, dueAt: schedule.dueAt.getTime() });
	}
	due.sort((a, b) => a.dueAt - b.dueAt);
	const allowance = Math.max(0, NEW_CARDS_PER_DAY - newCardsToday(log, now, timeZone));
	return [...due.map((entry) => entry.card), ...fresh.slice(0, allowance)];
}
