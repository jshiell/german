import { isLevel, type Level } from '#lib/levels.ts';
import { type Clock, systemClock } from '#lib/time/clock.ts';
import { parseAllowance } from '#lib/scheduling/allowance.ts';
import { DEFAULT_LIMITS, type Limits, LimitSchema } from '#lib/scheduling/limits.ts';
import { type IDBPDatabase, type IDBPTransaction, openDB } from 'idb';
import {
	CURRENT_SCHEMA_VERSION,
	type ProgressRecord,
	ProgressRecordSchema,
	type ReviewLogEntry,
	ReviewLogEntrySchema
} from '#lib/progress/schema.ts';
import type { ProgressStore } from '#lib/progress/store.ts';
import type { SyncDocument } from '#lib/sync/document.ts';
import { changesFrom } from '#lib/sync/merge.ts';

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

/** The rows that pass the record schema; a damaged row is left out, as if absent. */
function validRecords(rows: unknown[]): ProgressRecord[] {
	return rows.flatMap((row) => {
		const parsed = ProgressRecordSchema.safeParse(row);
		return parsed.success ? [parsed.data] : [];
	});
}

/** The log rows that pass the entry schema; a damaged row is left out. */
function validEntries(rows: unknown[]): ReviewLogEntry[] {
	return rows.flatMap((row) => {
		const parsed = ReviewLogEntrySchema.safeParse(row);
		return parsed.success ? [parsed.data] : [];
	});
}

function toLevel(value: unknown): Level | null {
	return typeof value === 'string' && isLevel(value) ? value : null;
}

/**
 * The `settings` key of each synced setting's time of change. Without one, a stored value is
 * from before times were kept, or from an import.
 */
const CHANGED_AT_KEYS = {
	level: 'levelChangedAt',
	cards: 'cardLimitChangedAt',
	points: 'pointLimitChangedAt'
} as const;

/** The `settings` key of each daily limit; one each, so that two saves cannot overwrite each other. */
const LIMIT_KEYS = { cards: 'newCardsPerDay', points: 'newPointsPerDay' } as const;

function toLimit(value: unknown, kind: keyof Limits): number {
	const parsed = LimitSchema.safeParse(value);
	return parsed.success ? parsed.data : DEFAULT_LIMITS[kind];
}

function toLimits(cards: unknown, points: unknown): Limits {
	return { cards: toLimit(cards, 'cards'), points: toLimit(points, 'points') };
}

/** The `settings` keys of the sync state, which is this device's own. */
const SYNC_CODE_KEY = 'syncCode';
const LAST_SYNC_AT_KEY = 'lastSyncAt';

/** Everything a sync exchanges, read with requests on `tx` alone. */
async function readSyncDocument(
	tx: IDBPTransaction<unknown, string[], 'readonly' | 'readwrite'>
): Promise<SyncDocument> {
	const settings = tx.objectStore('settings');
	const limit = (value: unknown) => LimitSchema.safeParse(value).data ?? null;
	const [records, reviewLog, level, cards, points, ...times] = await Promise.all([
		tx.objectStore('records').getAll(),
		tx.objectStore('reviewLog').getAll(),
		settings.get('level').then(toLevel),
		settings.get(LIMIT_KEYS.cards).then(limit),
		settings.get(LIMIT_KEYS.points).then(limit),
		settings.get(CHANGED_AT_KEYS.level),
		settings.get(CHANGED_AT_KEYS.cards),
		settings.get(CHANGED_AT_KEYS.points)
	]);
	const changedAt = (value: unknown, time: unknown) =>
		value === null ? null : Number.isFinite(time) ? (time as number) : 0;
	return {
		format: 1,
		changedAt: {
			level: changedAt(level, times[0]),
			cards: changedAt(cards, times[1]),
			points: changedAt(points, times[2])
		},
		progress: {
			schemaVersion: CURRENT_SCHEMA_VERSION,
			// A fixed value beside a null time, as app versions may differ in their defaults.
			settings: { level, newPerDay: { cards: cards ?? 0, points: points ?? 0 } },
			records: validRecords(records),
			reviewLog: validEntries(reviewLog)
		}
	};
}

export async function openProgressStore({
	name,
	clock = systemClock,
	onWrite = () => {}
}: {
	name: string;
	clock?: Clock;
	/** Runs after each write of progress or settings made here, not after a merge. */
	onWrite?: () => void;
}): Promise<ProgressStore> {
	let connection: Promise<Database> | undefined;
	let closed = false;

	/**
	 * The open connection, or a new one if the last one closed. Ask for it for each call and
	 * never hold it. Not `async`: a call made just before `close()` must still run first.
	 */
	function connect(): Promise<Database> {
		if (closed) return Promise.reject(new Error('Progress store is closed'));
		if (connection) return connection;
		const forget = () => {
			// A late event from an old connection must not drop a newer one.
			if (connection === opening) connection = undefined;
		};
		const opening: Promise<Database> = openDB(name, 2, {
			upgrade(database, oldVersion) {
				// Version 2 changes no rows. It stops an older copy of the app opening a database
				// with verb forms records, which it would drop.
				if (oldVersion < 1) {
					database.createObjectStore('records', { keyPath: 'key' });
					database.createObjectStore('reviewLog', { autoIncrement: true });
					database.createObjectStore('settings');
				}
			},
			blocking(_current, _blocked, event) {
				(event.target as IDBDatabase).close();
				forget();
			},
			terminated: forget
		}).catch((error) => {
			forget();
			throw error;
		});
		connection = opening;
		return opening;
	}

	/** Stores a synced setting and the time of the change together. */
	async function putSetting(value: unknown, key: string, changedAtKey: string) {
		await writeAtomically(await connect(), ['settings'], (tx, track) => {
			track(tx.objectStore('settings').put(value, key));
			track(tx.objectStore('settings').put(clock.now(), changedAtKey));
		});
		onWrite();
	}

	// Opened now so that storage that cannot open at all is reported here.
	await connect();

	return {
		async getRecord(key) {
			const db = await connect();
			const parsed = ProgressRecordSchema.safeParse(await db.get('records', key));
			return parsed.success ? parsed.data : undefined;
		},
		async putRecord(record) {
			const valid = ProgressRecordSchema.parse(record);
			await (await connect()).put('records', valid);
			onWrite();
		},
		async putRecords(records) {
			const valid = records.map((record) => ProgressRecordSchema.parse(record));
			if (valid.length === 0) return;
			await writeAtomically(await connect(), ['records'], (tx, track) => {
				for (const record of valid) track(tx.objectStore('records').put(record));
			});
			onWrite();
		},
		async listRecords() {
			return validRecords(await (await connect()).getAll('records'));
		},
		async countSkippedRecords() {
			const rows = await (await connect()).getAll('records');
			return rows.length - validRecords(rows).length;
		},
		async saveReview({ record, entry }) {
			const valid = ProgressRecordSchema.parse(record);
			const validEntry = ReviewLogEntrySchema.parse(entry);
			await writeAtomically(await connect(), ['records', 'reviewLog'], (tx, track) => {
				track(tx.objectStore('records').put(valid));
				track(tx.objectStore('reviewLog').add(validEntry));
			});
			onWrite();
		},
		async logReview(entry) {
			const valid = ReviewLogEntrySchema.parse(entry);
			await (await connect()).add('reviewLog', valid);
			onWrite();
		},
		async listReviewLog() {
			return validEntries(await (await connect()).getAll('reviewLog'));
		},
		async replaceAll(data) {
			await writeAtomically(await connect(), ['records', 'reviewLog', 'settings'], (tx, track) => {
				track(tx.objectStore('records').clear());
				track(tx.objectStore('reviewLog').clear());
				for (const record of data.records) track(tx.objectStore('records').put(record));
				for (const entry of data.reviewLog) track(tx.objectStore('reviewLog').add(entry));
				track(
					data.settings.level === null
						? tx.objectStore('settings').delete('level')
						: tx.objectStore('settings').put(data.settings.level, 'level')
				);
				for (const kind of ['cards', 'points'] as const) {
					track(tx.objectStore('settings').put(data.settings.newPerDay[kind], LIMIT_KEYS[kind]));
				}
				for (const key of Object.values(CHANGED_AT_KEYS)) {
					track(tx.objectStore('settings').delete(key));
				}
			});
			onWrite();
		},
		async getLastExportAt() {
			const at = await (await connect()).get('settings', 'lastExportAt');
			return typeof at === 'number' ? at : null;
		},
		async setLastExportAt(at) {
			await (await connect()).put('settings', at, 'lastExportAt');
		},
		async getAllowance() {
			return parseAllowance(await (await connect()).get('settings', 'allowance'));
		},
		async setAllowance(allowance) {
			await (await connect()).put('settings', allowance, 'allowance');
		},
		async getLimits() {
			const db = await connect();
			const [cards, points] = await Promise.all([
				db.get('settings', LIMIT_KEYS.cards),
				db.get('settings', LIMIT_KEYS.points)
			]);
			return toLimits(cards, points);
		},
		async setLimit(kind, value) {
			const valid = LimitSchema.parse(value);
			await putSetting(valid, LIMIT_KEYS[kind], CHANGED_AT_KEYS[kind]);
		},
		async hasProgress() {
			const db = await connect();
			const [records, log] = await Promise.all([db.count('records'), db.count('reviewLog')]);
			return records + log > 0;
		},
		async getLevel() {
			return toLevel(await (await connect()).get('settings', 'level'));
		},
		async exportData(exportedAt) {
			const db = await connect();
			const tx = db.transaction(['records', 'reviewLog', 'settings'], 'readonly');
			const [records, reviewLog, level, cards, points] = await Promise.all([
				tx.objectStore('records').getAll(),
				tx.objectStore('reviewLog').getAll(),
				tx.objectStore('settings').get('level').then(toLevel),
				tx.objectStore('settings').get(LIMIT_KEYS.cards),
				tx.objectStore('settings').get(LIMIT_KEYS.points)
			]);
			return {
				schemaVersion: CURRENT_SCHEMA_VERSION,
				exportedAt,
				settings: { level, newPerDay: toLimits(cards, points) },
				records: validRecords(records),
				reviewLog: validEntries(reviewLog)
			};
		},
		async getSyncCode() {
			const code = await (await connect()).get('settings', SYNC_CODE_KEY);
			return typeof code === 'string' ? code : null;
		},
		async setSyncCode(code) {
			const tx = (await connect()).transaction('settings', 'readwrite');
			const free = typeof (await tx.store.get(SYNC_CODE_KEY)) !== 'string';
			if (free) await tx.store.put(code, SYNC_CODE_KEY);
			await tx.done;
			return free;
		},
		async clearSyncCode() {
			await writeAtomically(await connect(), ['settings'], (tx, track) => {
				track(tx.objectStore('settings').delete(SYNC_CODE_KEY));
				track(tx.objectStore('settings').delete(LAST_SYNC_AT_KEY));
			});
		},
		async getLastSyncAt() {
			const at = await (await connect()).get('settings', LAST_SYNC_AT_KEY);
			return typeof at === 'number' ? at : null;
		},
		async setLastSyncAt(at, code) {
			const tx = (await connect()).transaction('settings', 'readwrite');
			if ((await tx.store.get(SYNC_CODE_KEY)) === code) await tx.store.put(at, LAST_SYNC_AT_KEY);
			await tx.done;
		},
		async mergeDocument(remote, code) {
			const db = await connect();
			// Read, compute and write in one transaction, awaiting only its own requests, so that
			// nothing else changes the store between them.
			const tx = db.transaction(['records', 'reviewLog', 'settings'], 'readwrite');
			const pending: Promise<unknown>[] = [tx.done];
			try {
				const settings = tx.objectStore('settings');
				if (((await settings.get(SYNC_CODE_KEY)) ?? null) !== code) {
					await tx.done;
					return null;
				}
				const changes = changesFrom(await readSyncDocument(tx), remote);
				for (const record of changes.records) {
					pending.push(tx.objectStore('records').put(record));
				}
				for (const entry of changes.reviewLog) {
					pending.push(tx.objectStore('reviewLog').add(entry));
				}
				const { level, cards, points } = changes.settings;
				if (level) {
					pending.push(
						level.value === null ? settings.delete('level') : settings.put(level.value, 'level'),
						settings.put(level.changedAt, CHANGED_AT_KEYS.level)
					);
				}
				for (const [kind, limit] of [['cards', cards] as const, ['points', points] as const]) {
					if (!limit) continue;
					pending.push(
						settings.put(limit.value, LIMIT_KEYS[kind]),
						settings.put(limit.changedAt, CHANGED_AT_KEYS[kind])
					);
				}
				const changed =
					changes.records.length + changes.reviewLog.length > 0 ||
					Object.keys(changes.settings).length > 0;
				const document = await readSyncDocument(tx);
				await Promise.all(pending);
				return { changed, document };
			} catch (error) {
				try {
					tx.abort();
				} catch {
					// already finished or aborted
				}
				await Promise.allSettled(pending);
				throw error;
			}
		},
		async syncDocument() {
			const db = await connect();
			return readSyncDocument(db.transaction(['records', 'reviewLog', 'settings'], 'readonly'));
		},
		async setLevel(level) {
			if (!isLevel(level)) throw new Error(`Unknown level: ${level}`);
			await putSetting(level, 'level', CHANGED_AT_KEYS.level);
		},
		close() {
			closed = true;
			// A reopen that fails is already reported to the call that asked for it.
			connection?.then(
				(db) => db.close(),
				() => {}
			);
		}
	};
}
