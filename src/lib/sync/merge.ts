import type { ProgressRecord } from '#lib/progress/schema.ts';
import { parseSchedule } from '#lib/scheduling/schedule.ts';
import { canonical, type SyncDocument } from '#lib/sync/document.ts';

/** What a device has to write to hold the merge of its own document and the server's. */
export interface Changes {
	records: ProgressRecord[];
}

const lastReview = (record: ProgressRecord) =>
	parseSchedule(record.schedule)?.lastReviewAt?.getTime() ?? -Infinity;

/** The schedule of the later review, the rest of the later change; ties go to the server. */
function mergeRecord(local: ProgressRecord, remote: ProgressRecord): ProgressRecord {
	const later = remote.updatedAt >= local.updatedAt ? remote : local;
	const reviewed = lastReview(remote) >= lastReview(local) ? remote : local;
	return { ...later, schedule: reviewed.schedule };
}

export function changesFrom(local: SyncDocument, remote: SyncDocument): Changes {
	const mine = new Map(local.progress.records.map((record) => [record.key, record]));
	const records = remote.progress.records.flatMap((theirs) => {
		const own = mine.get(theirs.key);
		if (!own) return [theirs];
		const merged = mergeRecord(own, theirs);
		return canonical(merged) === canonical(own) ? [] : [merged];
	});
	return { records };
}
