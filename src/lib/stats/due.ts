import type { Content, Deck } from '#lib/content/schema.ts';
import { cardsForDeck } from '#lib/flashcards/cards.ts';
import { decksForLevel } from '#lib/flashcards/decks.ts';
import { buildQueue } from '#lib/flashcards/queue.ts';
import { pointsForLevel } from '#lib/grammar/points.ts';
import { buildPointQueue } from '#lib/grammar/queue.ts';
import type { Level } from '#lib/levels.ts';
import type { Extra } from '#lib/scheduling/allowance.ts';
import type { ProgressRecord, ReviewLogEntry } from '#lib/progress/schema.ts';
import { runtimeTimeZone } from '#lib/time/day.ts';

export interface StudyCounts {
	/** Cards the level's queue holds: due plus the new ones still allowed today. */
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
	timeZone?: string;
}

export function studyCounts({
	content,
	level,
	records,
	log,
	now,
	extra,
	timeZone = runtimeTimeZone()
}: StudyCountsInput): StudyCounts {
	const base = { records, log, now, timeZone };
	const decks = decksForLevel(content, level);

	let firstDeck: StudyCounts['firstDeck'];
	for (const deck of decks) {
		const cards = buildQueue({ cards: cardsForDeck(deck), ...base, extra: extra?.cards }).length;
		if (cards > 0) {
			firstDeck = { deck, cards };
			break;
		}
	}

	return {
		cards: buildQueue({ cards: decks.flatMap(cardsForDeck), ...base, extra: extra?.cards }).length,
		points: buildPointQueue({
			points: pointsForLevel(content, level),
			...base,
			extra: extra?.points
		}).length,
		firstDeck
	};
}
