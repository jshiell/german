import type { Level } from '#lib/levels.ts';
import type { Allowance } from '#lib/scheduling/allowance.ts';
import type { Limits } from '#lib/scheduling/limits.ts';
import type { ProgressExport, ProgressRecord, ReviewLogEntry } from '#lib/progress/schema.ts';
import type { SyncDocument } from '#lib/sync/document.ts';

export interface ProgressStore {
	getRecord(key: string): Promise<ProgressRecord | undefined>;
	putRecord(record: ProgressRecord): Promise<void>;
	/** Writes all of them in one transaction: if one fails, none is stored. */
	putRecords(records: ProgressRecord[]): Promise<void>;
	listRecords(): Promise<ProgressRecord[]>;
	/** How many stored records fail the record schema and are left out of reads. */
	countSkippedRecords(): Promise<number>;
	saveReview(review: { record: ProgressRecord; entry: ReviewLogEntry }): Promise<void>;
	/** Appends one log entry that belongs to no record. */
	logReview(entry: ReviewLogEntry): Promise<void>;
	listReviewLog(): Promise<ReviewLogEntry[]>;
	exportData(exportedAt: string): Promise<ProgressExport>;
	replaceAll(data: ProgressExport): Promise<void>;
	getLastExportAt(): Promise<number | null>;
	setLastExportAt(at: number): Promise<void>;
	getAllowance(): Promise<Allowance | null>;
	setAllowance(allowance: Allowance): Promise<void>;
	getLimits(): Promise<Limits>;
	setLimit(kind: keyof Limits, value: number): Promise<void>;
	hasProgress(): Promise<boolean>;
	getLevel(): Promise<Level | null>;
	setLevel(level: Level): Promise<void>;
	getSyncCode(): Promise<string | null>;
	/** Stores the code only if none is stored, and says whether it did. */
	setSyncCode(code: string): Promise<boolean>;
	/** Removes the code and the time of the last sync. */
	clearSyncCode(): Promise<void>;
	getLastSyncAt(): Promise<number | null>;
	/** Records a sync, unless `code` is no longer the stored one. */
	setLastSyncAt(at: number, code: string): Promise<void>;
	/** What a sync exchanges, from one transaction. */
	syncDocument(): Promise<SyncDocument>;
	/**
	 * Merges `remote` in, in one transaction, and returns whether anything came in and the document
	 * that results. Does nothing, and returns null, unless the stored sync code is `code`.
	 */
	mergeDocument(
		remote: SyncDocument,
		code: string | null
	): Promise<{ changed: boolean; document: SyncDocument } | null>;
	close(): void;
}
