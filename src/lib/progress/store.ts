import type { ProgressRecord } from '#lib/progress/schema.ts';

export interface ProgressStore {
	getRecord(key: string): Promise<ProgressRecord | undefined>;
	putRecord(record: ProgressRecord): Promise<void>;
	listRecords(): Promise<ProgressRecord[]>;
	close(): void;
}
