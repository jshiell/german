import type { Content } from '#lib/content/schema.ts';
import { cardsForDeck } from '#lib/flashcards/cards.ts';
import { decksForLevel } from '#lib/flashcards/decks.ts';
import { pointKey, pointsForLevel } from '#lib/grammar/points.ts';
import type { Level } from '#lib/levels.ts';
import type { ProgressRecord } from '#lib/progress/schema.ts';
import { isNewSchedule } from '#lib/scheduling/queue.ts';
import { parseSchedule } from '#lib/scheduling/schedule.ts';

export interface Count {
	started: number;
	total: number;
	learned: number;
}

export interface LevelProgress {
	cards: Count;
	points: Count;
}

const LEARNED_INTERVAL_DAYS = 21;

export function isLearned(record: ProgressRecord): boolean {
	const schedule = parseSchedule(record.schedule);
	return schedule !== null && schedule.scheduledDays >= LEARNED_INTERVAL_DAYS;
}

function keysOf(records: ProgressRecord[]): Set<string> {
	return new Set(records.map((record) => record.key));
}

function count(keys: string[], startedKeys: Set<string>, learnedKeys: Set<string>): Count {
	return {
		started: keys.filter((key) => startedKeys.has(key)).length,
		total: keys.length,
		learned: keys.filter((key) => learnedKeys.has(key)).length
	};
}

/**
 * Started means a readable schedule that has left the new state; learned, a readable schedule with an
 * interval of at least 21 days. Suspended items still count.
 */
export function levelProgress({
	content,
	level,
	records
}: {
	content: Content;
	level: Level;
	records: ProgressRecord[];
}): LevelProgress {
	const startedKeys = keysOf(records.filter((record) => !isNewSchedule(record.schedule)));
	const learnedKeys = keysOf(records.filter(isLearned));
	const cardKeys = decksForLevel(content, level)
		.flatMap(cardsForDeck)
		.map((card) => card.key);
	const pointKeys = pointsForLevel(content, level).map(pointKey);
	return {
		cards: count(cardKeys, startedKeys, learnedKeys),
		points: count(pointKeys, startedKeys, learnedKeys)
	};
}
