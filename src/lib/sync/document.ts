import type { ProgressExport } from '#lib/progress/schema.ts';

/** When each synced setting was last changed; null if nothing readable is stored. */
export interface ChangedAt {
	level: number | null;
	cards: number | null;
	points: number | null;
}

/** What devices exchange: the progress, and when its settings were changed. */
export interface SyncDocument {
	format: 1;
	changedAt: ChangedAt;
	progress: Omit<ProgressExport, 'exportedAt'>;
}

/** By code unit, not by locale, so that every device writes the same order. */
const compare = (a: string | number, b: string | number) => (a < b ? -1 : a > b ? 1 : 0);

const sortKeys = (_key: string, value: unknown) =>
	typeof value === 'object' && value !== null && !Array.isArray(value)
		? Object.fromEntries(Object.entries(value).sort(([a], [b]) => compare(a, b)))
		: value;

/** The one text for this progress: equal progress gives equal text. */
export function serialise(document: SyncDocument): string {
	const { records, reviewLog } = document.progress;
	const ordered: SyncDocument = {
		...document,
		progress: {
			...document.progress,
			records: records.toSorted((a, b) => compare(a.key, b.key)),
			reviewLog: reviewLog.toSorted(
				(a, b) => compare(a.key, b.key) || compare(a.at, b.at) || compare(a.grade, b.grade)
			)
		}
	};
	return JSON.stringify(ordered, sortKeys);
}
