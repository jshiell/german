import type { Content } from '#lib/content/schema.ts';
import type { ProgressRecord } from '#lib/progress/schema.ts';
import { buildReviewQueue } from '#lib/review/queue.ts';
import { parseSchedule } from '#lib/scheduling/schedule.ts';
import { dayKey, daysBetween, nextDayKey, runtimeTimeZone } from '#lib/time/day.ts';

const FORECAST_DAYS = 7;

export interface Forecast {
	/** Due after `now` but before local midnight. */
	laterToday: number;
	/** The seven local days after today, tomorrow first. */
	days: { day: string; count: number }[];
}

/**
 * How many reviews fall due later today and on each of the next seven days, counting what Review
 * would offer. Each item counts on the day it is now due; reviews done before then are not predicted.
 */
export function reviewForecast({
	content,
	records,
	now,
	timeZone = runtimeTimeZone()
}: {
	content: Content;
	records: ProgressRecord[];
	now: number;
	timeZone?: string;
}): Forecast {
	const today = dayKey(now, timeZone);
	let day = today;
	const days = Array.from({ length: FORECAST_DAYS }, () => {
		day = nextDayKey(day);
		return { day, count: 0 };
	});
	let laterToday = 0;

	const byKey = new Map(records.map((record) => [record.key, record]));
	// With no upper bound on `now`, the queue holds everything Review would ever offer.
	const scheduled = buildReviewQueue({ content, records, now: Number.POSITIVE_INFINITY });
	for (const { key } of scheduled) {
		const dueAt = parseSchedule(byKey.get(key)!.schedule)!.dueAt.getTime();
		if (dueAt <= now) continue;
		const ahead = daysBetween(today, dayKey(dueAt, timeZone));
		if (ahead === 0) laterToday++;
		else if (ahead <= FORECAST_DAYS) days[ahead - 1]!.count++;
	}
	return { laterToday, days };
}
