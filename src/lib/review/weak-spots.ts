import type { Content } from '#lib/content/schema.ts';
import type { ProgressRecord, ReviewLogEntry } from '#lib/progress/schema.ts';
import { reviewItems, type ReviewItem } from '#lib/review/queue.ts';
import type { GradeName } from '#lib/scheduling/scheduler.ts';
import { dayKey, daysBetween, runtimeTimeZone } from '#lib/time/day.ts';

/** Days whose misses count: today and the 29 before it. */
export const WINDOW_DAYS = 30;
/** Misses within the window that make an item a weak spot. */
export const MIN_MISSES = 2;

/**
 * Every card and point graded Again often enough lately, suspended ones left out: most misses
 * first, then the latest miss, then content order.
 */
export function weakSpots({
	content,
	records,
	log,
	now,
	timeZone = runtimeTimeZone()
}: {
	content: Content;
	records: ProgressRecord[];
	log: ReviewLogEntry[];
	now: number;
	timeZone?: string;
}): (ReviewItem & { misses: number })[] {
	const today = dayKey(now, timeZone);
	const missed = new Map<string, { misses: number; latest: number }>();
	for (const { key, at, grade } of log) {
		if (grade !== 'again') continue;
		const age = daysBetween(dayKey(at, timeZone), today);
		if (age < 0 || age >= WINDOW_DAYS) continue;
		const { misses, latest } = missed.get(key) ?? { misses: 0, latest: at };
		missed.set(key, { misses: misses + 1, latest: Math.max(latest, at) });
	}

	const suspended = new Set(records.filter((record) => record.suspended).map(({ key }) => key));
	return reviewItems(content)
		.flatMap((item) => {
			const found = missed.get(item.key);
			if (!found || found.misses < MIN_MISSES || suspended.has(item.key)) return [];
			return [{ item, ...found }];
		})
		.sort((a, b) => b.misses - a.misses || b.latest - a.latest)
		.map(({ item, misses }) => ({ ...item, misses }));
}

/**
 * Grades an item in practice, which saves nothing: Again brings it round in the same session and
 * any other grade drops it. A point moves on to its next sentence.
 */
export function practiceReview({
	grade,
	now,
	reps
}: {
	grade: GradeName;
	now: number;
	reps: number;
}) {
	return { dueAt: grade === 'again' ? now : Infinity, reps: reps + 1 };
}

/**
 * The review count practice starts each key from: the stored one moved on by a draw, so that a
 * point does not open on the same sentence every time.
 */
export function practiceReps(
	stored: Record<string, number>,
	keys: string[],
	random: () => number
): Record<string, number> {
	return Object.fromEntries(
		keys.map((key) => [key, (stored[key] ?? 0) + Math.floor(random() * 1_000_000)])
	);
}

/** The order practice takes: a draw for each item, sorted by it. */
export function practiceOrder<T>(items: T[], random: () => number): T[] {
	return items
		.map((item) => ({ item, draw: random() }))
		.sort((a, b) => a.draw - b.draw)
		.map(({ item }) => item);
}
