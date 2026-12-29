import type { Content } from '#lib/content/schema.ts';
import { cardsForDeck, type FlashCard } from '#lib/flashcards/cards.ts';
import { pointEntry, type PointEntry } from '#lib/grammar/points.ts';
import type { ProgressRecord } from '#lib/progress/schema.ts';
import { queueWithin } from '#lib/scheduling/queue.ts';
import { runtimeTimeZone, startOfNextDay } from '#lib/time/day.ts';

/** A card or a grammar point, as the mixed review session holds them. */
export type ReviewItem =
	{ key: string; kind: 'card'; card: FlashCard } | ({ kind: 'point' } & PointEntry);

/** Every card and point of every level, cards first, each in content order. */
export function reviewItems(content: Content): ReviewItem[] {
	const cards = content.decks
		.flatMap(cardsForDeck)
		.map((card): ReviewItem => ({ key: card.key, kind: 'card', card }));
	const points = content.grammar.map((point): ReviewItem => ({
		kind: 'point',
		...pointEntry(point)
	}));
	return [...cards, ...points];
}

/** Every card and point with a schedule that Review would ever offer, however far ahead it is due. */
export function scheduledReviews(content: Content, records: ProgressRecord[]): ReviewItem[] {
	return reviewsDueBefore(content, records, Number.POSITIVE_INFINITY);
}

/** Every card and point of every level due today, earliest first. Nothing new. */
export function buildReviewQueue({
	content,
	records,
	now,
	timeZone = runtimeTimeZone()
}: {
	content: Content;
	records: ProgressRecord[];
	now: number;
	timeZone?: string;
}): ReviewItem[] {
	return reviewsDueBefore(content, records, startOfNextDay(now, timeZone));
}

function reviewsDueBefore(
	content: Content,
	records: ProgressRecord[],
	dueBefore: number
): ReviewItem[] {
	return queueWithin({ entries: reviewItems(content), records, dueBefore, allowance: 0 });
}
