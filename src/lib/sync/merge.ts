import type { Level } from '#lib/levels.ts';
import type { ProgressRecord, ReviewLogEntry } from '#lib/progress/schema.ts';
import { parseSchedule } from '#lib/scheduling/schedule.ts';
import { canonical, type SyncDocument } from '#lib/sync/document.ts';

interface Setting<Value> {
	value: Value;
	changedAt: number;
}

/** What a device has to write to hold the merge of its own document and the server's. */
export interface Changes {
	records: ProgressRecord[];
	reviewLog: ReviewLogEntry[];
	settings: {
		level?: Setting<Level | null>;
		cards?: Setting<number>;
		points?: Setting<number>;
	};
}

const lastReview = (record: ProgressRecord) =>
	parseSchedule(record.schedule)?.lastReviewAt?.getTime() ?? -Infinity;

/** The schedule of the later review, the rest of the later change; ties go to the server. */
function mergeRecord(local: ProgressRecord, remote: ProgressRecord): ProgressRecord {
	const later = remote.updatedAt >= local.updatedAt ? remote : local;
	const reviewed = lastReview(remote) >= lastReview(local) ? remote : local;
	return { ...later, schedule: reviewed.schedule };
}

/** The entries of `remote` beyond the number of copies of each that `local` holds. */
function missingEntries(local: ReviewLogEntry[], remote: ReviewLogEntry[]): ReviewLogEntry[] {
	const held = new Map<string, number>();
	for (const entry of local) held.set(canonical(entry), (held.get(canonical(entry)) ?? 0) + 1);
	return remote.filter((entry) => {
		const id = canonical(entry);
		const copies = held.get(id) ?? 0;
		held.set(id, copies - 1);
		return copies <= 0;
	});
}

/**
 * The server's setting, if it replaces this device's: the later change wins, a tie goes to the
 * server, and nothing stored loses to anything.
 */
function newer<Value>(
	mine: { value: Value; changedAt: number | null },
	theirs: { value: Value; changedAt: number | null }
): Setting<Value> | undefined {
	const { value, changedAt } = theirs;
	if (changedAt === null) return undefined;
	if (mine.changedAt !== null && mine.changedAt > changedAt) return undefined;
	if (mine.changedAt === changedAt && mine.value === value) return undefined;
	return { value, changedAt };
}

function changedSettings(local: SyncDocument, remote: SyncDocument): Changes['settings'] {
	const level = (document: SyncDocument) => ({
		value: document.progress.settings.level,
		changedAt: document.changedAt.level
	});
	const limit = (document: SyncDocument, kind: 'cards' | 'points') => ({
		value: document.progress.settings.newPerDay[kind],
		changedAt: document.changedAt[kind]
	});
	const changed = {
		level: newer(level(local), level(remote)),
		cards: newer(limit(local, 'cards'), limit(remote, 'cards')),
		points: newer(limit(local, 'points'), limit(remote, 'points'))
	};
	return Object.fromEntries(Object.entries(changed).filter(([, setting]) => setting !== undefined));
}

export function changesFrom(local: SyncDocument, remote: SyncDocument): Changes {
	const mine = new Map(local.progress.records.map((record) => [record.key, record]));
	const records = remote.progress.records.flatMap((theirs) => {
		const own = mine.get(theirs.key);
		if (!own) return [theirs];
		const merged = mergeRecord(own, theirs);
		return canonical(merged) === canonical(own) ? [] : [merged];
	});
	return {
		records,
		reviewLog: missingEntries(local.progress.reviewLog, remote.progress.reviewLog),
		settings: changedSettings(local, remote)
	};
}
