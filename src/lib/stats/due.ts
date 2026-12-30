import type { Content, Deck } from '#lib/content/schema.ts';
import { cardsForDeck, type FlashCard } from '#lib/flashcards/cards.ts';
import { decksForLevel } from '#lib/flashcards/decks.ts';
import { newCardAllowance } from '#lib/flashcards/queue.ts';
import { pointsForLevel } from '#lib/grammar/points.ts';
import { buildPointQueue } from '#lib/grammar/queue.ts';
import type { Level } from '#lib/levels.ts';
import { CARDS_STEP, type Extra, POINTS_STEP } from '#lib/scheduling/allowance.ts';
import type { Limits } from '#lib/scheduling/limits.ts';
import { queueWithin } from '#lib/scheduling/queue.ts';
import type { ProgressRecord, ReviewLogEntry } from '#lib/progress/schema.ts';
import { runtimeTimeZone, startOfNextDay } from '#lib/time/day.ts';

export interface StudyCounts {
	/** Cards the level's queue holds: due today plus the new ones still allowed today. */
	cards: number;
	/** Points the level's queue holds. */
	points: number;
	/** The first deck with something to study and what its own study page will offer. */
	firstDeck: { deck: Deck; cards: number } | undefined;
}

export interface StudyCountsInput {
	content: Content;
	level: Level;
	records: ProgressRecord[];
	log: ReviewLogEntry[];
	now: number;
	/** Extra new cards and points the learner asked for today. */
	extra?: Extra;
	/** How many new items a day; the defaults when absent. */
	limits?: Limits;
	timeZone?: string;
}

export function studyCounts({
	content,
	level,
	records,
	log,
	now,
	extra,
	limits,
	timeZone = runtimeTimeZone()
}: StudyCountsInput): StudyCounts {
	const base = { records, log, now, timeZone };
	const decks = decksForLevel(content, level);
	const allowance = newCardAllowance({
		records,
		log,
		now,
		extra: extra?.cards,
		newPerDay: limits?.cards,
		timeZone
	});
	const dueBefore = startOfNextDay(now, timeZone);
	const queuedCards = (entries: FlashCard[]) =>
		queueWithin({ entries, records, dueBefore, allowance }).length;

	let firstDeck: StudyCounts['firstDeck'];
	for (const deck of decks) {
		const cards = queuedCards(cardsForDeck(deck));
		if (cards > 0) {
			firstDeck = { deck, cards };
			break;
		}
	}

	return {
		cards: queuedCards(decks.flatMap(cardsForDeck)),
		points: buildPointQueue({
			points: pointsForLevel(content, level),
			...base,
			extra: extra?.points,
			newPerDay: limits?.points
		}).length,
		firstDeck
	};
}

/**
 * For a level with nothing to study: the step of each kind that would put something new in its
 * queue, 0 where a step would not.
 */
export function moreToOffer(input: StudyCountsInput): Extra {
	const { cards = 0, points = 0 } = input.extra ?? {};
	const counts = studyCounts({
		...input,
		extra: { cards: cards + CARDS_STEP, points: points + POINTS_STEP }
	});
	return {
		cards: counts.cards > 0 ? CARDS_STEP : 0,
		points: counts.points > 0 ? POINTS_STEP : 0
	};
}

/** The label of the button that adds these steps; a kind with nothing to add is left out. */
export function moreLabel({ cards, points }: Extra): string {
	const kinds = [cards > 0 && `${cards} cards`, points > 0 && `${points} points`];
	return `Study more (up to ${kinds.filter(Boolean).join(' and ')})`;
}
