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
