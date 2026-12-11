import type { Content, GrammarItem, GrammarPoint, Level } from '#lib/content/schema.ts';
import { recordKey } from '#lib/progress/schema.ts';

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

export function pointKey(point: GrammarPoint): string {
	return recordKey({ kind: 'point', itemId: point.id });
}

export function pointEntry(point: GrammarPoint): PointEntry {
	return { key: pointKey(point), point };
}
