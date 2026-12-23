import type { ReviewLogEntry } from '#lib/progress/schema.ts';
import { dayKey, runtimeTimeZone, startOfNextDay } from '#lib/time/day.ts';

/** The local day after the one containing `at`. Skipped dates (Pacific/Apia) are stepped over. */
function dayAfter(at: number, timeZone: string): string {
	return dayKey(startOfNextDay(at, timeZone), timeZone);
}

/**
 * Consecutive local days with at least one review, counted back from today, or from yesterday
 * when today has none yet. Entries on a later day than today are ignored.
 */
export function currentStreak(
	log: ReviewLogEntry[],
	now: number,
	timeZone: string = runtimeTimeZone()
): number {
	const today = dayKey(now, timeZone);
	const instantByDay = new Map<string, number>();
	for (const entry of log) {
		const day = dayKey(entry.at, timeZone);
		if (day <= today) instantByDay.set(day, entry.at);
	}

	const newestFirst = [...instantByDay.entries()].sort(([a], [b]) => (a < b ? 1 : -1));
	let expectedNext = today;
	let streak = 0;
	for (const [day, instant] of newestFirst) {
		const next = dayAfter(instant, timeZone);
		const continues = streak === 0 ? day === today || next === today : next === expectedNext;
		if (!continues) break;
		streak++;
		expectedNext = day;
	}
	return streak;
}
