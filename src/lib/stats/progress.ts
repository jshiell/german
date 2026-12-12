import type { Content } from '#lib/content/schema.ts';
import { cardsForDeck } from '#lib/flashcards/cards.ts';
import { decksForLevel } from '#lib/flashcards/decks.ts';
import { pointKey, pointsForLevel } from '#lib/grammar/points.ts';
import type { Level } from '#lib/levels.ts';
import type { ProgressRecord } from '#lib/progress/schema.ts';
import { NEW_STATE } from '#lib/scheduling/queue.ts';
import { parseSchedule } from '#lib/scheduling/schedule.ts';

export interface Count {
	started: number;
	total: number;
}

export interface LevelProgress {
	cards: Count;
	points: Count;
}

function count(keys: string[], startedKeys: Set<string>): Count {
	return { started: keys.filter((key) => startedKeys.has(key)).length, total: keys.length };
}

/** Started means a readable schedule that has left the new state. Suspended items still count. */
export function levelProgress({
	content,
	level,
	records
}: {
	content: Content;
	level: Level;
	records: ProgressRecord[];
}): LevelProgress {
	const startedKeys = new Set(
		records
			.filter((record) => {
				const schedule = parseSchedule(record.schedule);
				return schedule !== null && schedule.state !== NEW_STATE;
			})
			.map((record) => record.key)
	);
	const cardKeys = decksForLevel(content, level)
		.flatMap(cardsForDeck)
		.map((card) => card.key);
	const pointKeys = pointsForLevel(content, level).map(pointKey);
	return { cards: count(cardKeys, startedKeys), points: count(pointKeys, startedKeys) };
}
