import type { Content } from '#lib/content/schema.ts';
import { cardsForDeck, type FlashCard } from '#lib/flashcards/cards.ts';
import { pointEntry, type PointEntry } from '#lib/grammar/points.ts';
import type { ProgressRecord } from '#lib/progress/schema.ts';
import { queueWithin } from '#lib/scheduling/queue.ts';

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
	// With no upper bound on `now`, the queue holds everything.
	return buildReviewQueue({ content, records, now: Number.POSITIVE_INFINITY });
}

/** Every due card and point of every level, earliest first. Nothing new. */
export function buildReviewQueue({
	content,
	records,
	now
}: {
	content: Content;
	records: ProgressRecord[];
	now: number;
}): ReviewItem[] {
	return queueWithin({ entries: reviewItems(content), records, now, allowance: 0 });
}
