import type { Deck } from '#lib/content/schema.ts';
import { cardsForDeck } from '#lib/flashcards/cards.ts';
import { plural } from '#lib/plural.ts';
import type { ProgressRecord } from '#lib/progress/schema.ts';
import { isNewSchedule, queueWithin } from '#lib/scheduling/queue.ts';
import { isLearned } from '#lib/stats/progress.ts';
import { runtimeTimeZone, startOfNextDay } from '#lib/time/day.ts';

/**
 * What the deck list says under a deck's title: null until one of its cards is started. Suspended
 * cards are left out of every number. New cards are not due, as all decks share the day's allowance.
 */
export function deckNote({
	deck,
	records,
	now,
	timeZone = runtimeTimeZone()
}: {
	deck: Deck;
	records: ProgressRecord[];
	now: number;
	timeZone?: string;
}): string | null {
	const byKey = new Map(records.map((record) => [record.key, record]));
	const cards = cardsForDeck(deck).filter((card) => !byKey.get(card.key)?.suspended);
	const stored = cards.flatMap((card) => byKey.get(card.key) ?? []);
	const started = stored.filter((record) => !isNewSchedule(record.schedule)).length;
	if (started === 0) return null;

	const allLearned = stored.length === cards.length && stored.every(isLearned);
	const state = allLearned
		? 'All learned'
		: `${started} of ${plural(cards.length, 'card')} started`;
	const due = queueWithin({
		entries: cards,
		records,
		dueBefore: startOfNextDay(now, timeZone),
		allowance: 0
	}).length;
	return due === 0 ? state : `${state} · ${due} due`;
}
