import type { ProgressRecord, ReviewLogEntry } from '#lib/progress/schema.ts';
import { parseSchedule } from '#lib/scheduling/schedule.ts';
import { dayKey, runtimeTimeZone, startOfNextDay } from '#lib/time/day.ts';

const NEW_STATE = 0;

/** Whether a stored schedule still counts as new: absent, unreadable or never graded. */
export function isNewSchedule(value: unknown): boolean {
	const schedule = parseSchedule(value);
	return schedule === null || schedule.state === NEW_STATE;
}

export interface KeyedQueueInput<T extends { key: string }> {
	entries: T[];
	records: ProgressRecord[];
	log: ReviewLogEntry[];
	now: number;
	/** Log keys with this prefix count against the day's new-item allowance. */
	keyPrefix: string;
	newPerDay: number;
	/** New items granted on top of `newPerDay` for today. */
	extra?: number;
	timeZone?: string;
}

/**
 * Items of this kind whose earliest review is today. An item whose schedule has more reviews than
 * the log was scheduled without one before (marked known), so today is not its first.
 */
function newItemsToday(
	log: ReviewLogEntry[],
	records: ProgressRecord[],
	keyPrefix: string,
	now: number,
	timeZone: string
): number {
	const logged = new Map<string, { first: number; count: number }>();
	for (const { key, at } of log) {
		if (!key.startsWith(keyPrefix)) continue;
		const seen = logged.get(key);
		if (seen === undefined) logged.set(key, { first: at, count: 1 });
		else {
			seen.first = Math.min(seen.first, at);
			seen.count += 1;
		}
	}
	const today = dayKey(now, timeZone);
	const firstToday = new Map(
		[...logged]
			.filter(([, { first }]) => dayKey(first, timeZone) === today)
			.map(([key, { count }]) => [key, count])
	);
	const unlogged = records.filter(({ key, schedule }) => {
		const count = firstToday.get(key);
		return count !== undefined && (parseSchedule(schedule)?.reps ?? 0) > count;
	});
	return firstToday.size - unlogged.length;
}

export interface AllowanceInput {
	records: ProgressRecord[];
	log: ReviewLogEntry[];
	now: number;
	/** Log keys with this prefix count against the day's new-item allowance. */
	keyPrefix: string;
	newPerDay: number;
	/** New items granted on top of `newPerDay` for today. */
	extra?: number;
	timeZone: string;
}

/** How many new items today still allows. */
export function newAllowance({
	records,
	log,
	now,
	keyPrefix,
	newPerDay,
	extra = 0,
	timeZone
}: AllowanceInput): number {
	return Math.max(0, newPerDay + extra - newItemsToday(log, records, keyPrefix, now, timeZone));
}

/**
 * Items due today by due time, then new items in order up to `allowance`. Suspended items are
 * skipped. `dueBefore` is the first instant that is not due.
 */
export function queueWithin<T extends { key: string }>({
	entries,
	records,
	dueBefore,
	allowance
}: {
	entries: T[];
	records: ProgressRecord[];
	dueBefore: number;
	allowance: number;
}): T[] {
	const byKey = new Map(records.map((record) => [record.key, record]));
	const due: { entry: T; dueAt: number }[] = [];
	const fresh: T[] = [];
	for (const entry of entries) {
		const record = byKey.get(entry.key);
		if (record?.suspended) continue;
		if (isNewSchedule(record?.schedule)) {
			fresh.push(entry);
			continue;
		}
		const dueAt = parseSchedule(record?.schedule)!.dueAt.getTime();
		if (dueAt < dueBefore) due.push({ entry, dueAt });
	}
	due.sort((a, b) => a.dueAt - b.dueAt);
	return [...due.map(({ entry }) => entry), ...fresh.slice(0, allowance)];
}

/** The queue within today's allowance, which the log decides. */
export function buildKeyedQueue<T extends { key: string }>({
	entries,
	records,
	log,
	now,
	keyPrefix,
	newPerDay,
	extra,
	timeZone = runtimeTimeZone()
}: KeyedQueueInput<T>): T[] {
	const allowance = newAllowance({ records, log, now, keyPrefix, newPerDay, extra, timeZone });
	return queueWithin({ entries, records, dueBefore: startOfNextDay(now, timeZone), allowance });
}
