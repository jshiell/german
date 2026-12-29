import type { GrammarPoint } from '#lib/content/schema.ts';
import { pointEntry, type PointEntry } from '#lib/grammar/points.ts';
import { KEY_PREFIX, type ProgressRecord, type ReviewLogEntry } from '#lib/progress/schema.ts';
import { DEFAULT_LIMITS } from '#lib/scheduling/limits.ts';
import { buildKeyedQueue } from '#lib/scheduling/queue.ts';

export interface PointQueueInput {
	points: GrammarPoint[];
	records: ProgressRecord[];
	log: ReviewLogEntry[];
	now: number;
	extra?: number;
	newPerDay?: number;
	timeZone?: string;
}

/** Points due today by due time, then new points in content order up to the day's allowance (`point:` log keys only). */
export function buildPointQueue({
	points,
	records,
	log,
	now,
	extra,
	newPerDay = DEFAULT_LIMITS.points,
	timeZone
}: PointQueueInput): PointEntry[] {
	return buildKeyedQueue({
		entries: points.map(pointEntry),
		records,
		log,
		now,
		keyPrefix: KEY_PREFIX.point,
		newPerDay,
		extra,
		timeZone
	});
}
