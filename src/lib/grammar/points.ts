import type { Content, GrammarItem, GrammarPoint, Level } from '#lib/content/schema.ts';
import { recordKey, type ProgressRecord } from '#lib/progress/schema.ts';
import { parseSchedule } from '#lib/scheduling/schedule.ts';

export interface PointEntry {
	key: string;
	point: GrammarPoint;
}

export function pointsForLevel(content: Content, level: Level): GrammarPoint[] {
	return content.grammar.filter((point) => point.level === level);
}

export function findPoint(content: Content, id: string): GrammarPoint | undefined {
	return content.grammar.find((point) => point.id === id);
}

/** The sentence for the next review: each review of a point moves on to the next item. */
export function itemFor(point: GrammarPoint, reps: number): GrammarItem {
	return point.items[reps % point.items.length]!;
}

/**
 * How far reviews have moved the options of the sentence `itemFor` gives: one further each time
 * that sentence comes round, so its right answer takes every position in turn. `choiceOptions` adds
 * the item's own starting place.
 */
export function optionShift(point: GrammarPoint, reps: number): number {
	const count = point.items.length;
	return (reps % count) + Math.floor(reps / count);
}

export function pointKey(point: GrammarPoint): string {
	return recordKey({ kind: 'point', itemId: point.id });
}

export function pointEntry(point: GrammarPoint): PointEntry {
	return { key: pointKey(point), point };
}

/** How often each stored record has been reviewed, by key. */
export function storedReps(records: ProgressRecord[]): Record<string, number> {
	return Object.fromEntries(
		records.map((record) => [record.key, parseSchedule(record.schedule)?.reps ?? 0])
	);
}
