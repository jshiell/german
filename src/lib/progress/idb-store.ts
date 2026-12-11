import { isLevel } from '#lib/levels.ts';
import { type IDBPDatabase, type IDBPTransaction, openDB } from 'idb';
import {
	type ProgressRecord,
	ProgressRecordSchema,
	type ReviewLogEntry
} from '#lib/progress/schema.ts';
import type { ProgressStore } from '#lib/progress/store.ts';

type StoreName = 'records' | 'reviewLog' | 'settings';
type Database = IDBPDatabase;

// A synchronous throw while queueing requests does not abort the transaction, so queued
// writes would still commit. Abort explicitly, and settle every request to avoid unhandled
// rejections.
async function writeAtomically(
	db: Database,
	stores: StoreName[],
	queue: (
		tx: IDBPTransaction<unknown, StoreName[], 'readwrite'>,
		track: (p: Promise<unknown>) => void
	) => void
): Promise<void> {
	const tx = db.transaction(stores, 'readwrite');
	const pending: Promise<unknown>[] = [tx.done];
	try {
		queue(tx as never, (p) => pending.push(p));
		await Promise.all(pending);
	} catch (error) {
		try {
			tx.abort();
		} catch {
			// already finished or aborted
		}
		await Promise.allSettled(pending);
		throw error;
	}
}

export async function openProgressStore({ name }: { name: string }): Promise<ProgressStore> {
	const db = await openDB(name, 1, {
		upgrade(database, oldVersion) {
			if (oldVersion < 1) {
				database.createObjectStore('records', { keyPath: 'key' });
				database.createObjectStore('reviewLog', { autoIncrement: true });
				database.createObjectStore('settings');
			}
		},
		blocking() {
			db.close();
		}
	});

	return {
		getRecord: (key) => db.get('records', key) as Promise<ProgressRecord | undefined>,
		async putRecord(record) {
			await db.put('records', ProgressRecordSchema.parse(record));
		},
		listRecords: () => db.getAll('records') as Promise<ProgressRecord[]>,
		async saveReview({ record, entry }) {
			const valid = ProgressRecordSchema.parse(record);
			await writeAtomically(db, ['records', 'reviewLog'], (tx, track) => {
				track(tx.objectStore('records').put(valid));
				track(tx.objectStore('reviewLog').add(entry));
			});
		},
		listReviewLog: () => db.getAll('reviewLog') as Promise<ReviewLogEntry[]>,
		async getLevel() {
			const level = await db.get('settings', 'level');
			return typeof level === 'string' && isLevel(level) ? level : null;
		},
		async setLevel(level) {
			if (!isLevel(level)) throw new Error(`Unknown level: ${level}`);
			await db.put('settings', level, 'level');
		},
		close: () => db.close()
	};
}
