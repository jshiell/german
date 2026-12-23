import type { ProgressRecord, ReviewLogEntry } from '#lib/progress/schema.ts';
import { parseSchedule } from '#lib/scheduling/schedule.ts';
import { dayKey, runtimeTimeZone } from '#lib/time/day.ts';

export const NEW_STATE = 0;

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

/** Items of this kind whose earliest review is today. */
function newItemsToday(
	log: ReviewLogEntry[],
	keyPrefix: string,
	now: number,
	timeZone: string
): number {
	const firstReview = new Map<string, number>();
	for (const { key, at } of log) {
		if (!key.startsWith(keyPrefix)) continue;
		const earliest = firstReview.get(key);
		if (earliest === undefined || at < earliest) firstReview.set(key, at);
	}
	const today = dayKey(now, timeZone);
	return [...firstReview.values()].filter((at) => dayKey(at, timeZone) === today).length;
}

export interface AllowanceInput {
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
	log,
	now,
	keyPrefix,
	newPerDay,
	extra = 0,
	timeZone
}: AllowanceInput): number {
	return Math.max(0, newPerDay + extra - newItemsToday(log, keyPrefix, now, timeZone));
}

/** Due items by due time, then new items in order up to `allowance`. Suspended items are skipped. */
export function queueWithin<T extends { key: string }>({
	entries,
	records,
	now,
	allowance
}: {
	entries: T[];
	records: ProgressRecord[];
	now: number;
	allowance: number;
}): T[] {
	const byKey = new Map(records.map((record) => [record.key, record]));
	const due: { entry: T; dueAt: number }[] = [];
	const fresh: T[] = [];
	for (const entry of entries) {
		const record = byKey.get(entry.key);
		if (record?.suspended) continue;
		const schedule = parseSchedule(record?.schedule);
		if (schedule === null || schedule.state === NEW_STATE) fresh.push(entry);
		else if (schedule.dueAt.getTime() <= now) due.push({ entry, dueAt: schedule.dueAt.getTime() });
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
	const allowance = newAllowance({ log, now, keyPrefix, newPerDay, extra, timeZone });
	return queueWithin({ entries, records, now, allowance });
}
