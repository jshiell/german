import type { GrammarPoint } from '#lib/content/schema.ts';
import { pointEntry, type PointEntry } from '#lib/grammar/points.ts';
import { KEY_PREFIX, type ProgressRecord, type ReviewLogEntry } from '#lib/progress/schema.ts';
import { buildKeyedQueue } from '#lib/scheduling/queue.ts';

export const NEW_POINTS_PER_DAY = 5;

export interface PointQueueInput {
	points: GrammarPoint[];
	records: ProgressRecord[];
	log: ReviewLogEntry[];
	now: number;
	extra?: number;
	timeZone?: string;
}

/** Due points by due time, then new points in content order up to the day's allowance (`point:` log keys only). */
export function buildPointQueue({
	points,
	records,
	log,
	now,
	extra,
	timeZone
}: PointQueueInput): PointEntry[] {
	return buildKeyedQueue({
		entries: points.map(pointEntry),
		records,
		log,
		now,
		keyPrefix: KEY_PREFIX.point,
		newPerDay: NEW_POINTS_PER_DAY,
		extra,
		timeZone
	});
}
