import { openDB } from 'idb';
import {
	type ProgressRecord,
	ProgressRecordSchema,
	type ReviewLogEntry
} from '#lib/progress/schema.ts';
import type { ProgressStore } from '#lib/progress/store.ts';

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
			const tx = db.transaction(['records', 'reviewLog'], 'readwrite');
			await Promise.all([
				tx.objectStore('records').put(valid),
				tx.objectStore('reviewLog').add(entry),
				tx.done
			]);
		},
		listReviewLog: () => db.getAll('reviewLog') as Promise<ReviewLogEntry[]>,
		close: () => db.close()
	};
}
