import type { Level } from '#lib/levels.ts';
import type { ProgressRecord, ReviewLogEntry } from '#lib/progress/schema.ts';

export interface ProgressStore {
	getRecord(key: string): Promise<ProgressRecord | undefined>;
	putRecord(record: ProgressRecord): Promise<void>;
	listRecords(): Promise<ProgressRecord[]>;
	saveReview(review: { record: ProgressRecord; entry: ReviewLogEntry }): Promise<void>;
	listReviewLog(): Promise<ReviewLogEntry[]>;
	getLevel(): Promise<Level | null>;
	setLevel(level: Level): Promise<void>;
	close(): void;
}
