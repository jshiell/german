import { describe, expect, it } from 'vitest';
import type { Level } from '#lib/levels.ts';
import type { ProgressRecord } from '#lib/progress/schema.ts';
import { CURRENT_SCHEMA_VERSION, recordKey } from '#lib/progress/schema.ts';
import type { ProgressStore } from '#lib/progress/store.ts';
import { DEFAULT_LIMITS } from '#lib/scheduling/limits.ts';

export interface StoreHandle {
	open(): Promise<ProgressStore>;
}

export function cardRecord(
	itemId: string,
	overrides: Partial<ProgressRecord> = {}
): ProgressRecord {
	return {
		key: recordKey({ kind: 'card', itemId, direction: 'de-en' }),
		kind: 'card',
		itemId,
		direction: 'de-en',
		suspended: false,
		schedule: { due: '2026-01-02T00:00:00.000Z' },
		updatedAt: 1000,
		...overrides
	};
}

export function runProgressStoreContract(name: string, makeHandle: () => StoreHandle) {
	describe(`${name} contract`, () => {
		it('keeps a record after reopen', async () => {
			const handle = makeHandle();
			const record = cardRecord('essen', { suspended: true });
			const first = await handle.open();
			await first.putRecord(record);
			first.close();

			const second = await handle.open();

			expect(await second.getRecord(record.key)).toEqual(record);
			expect(await second.getRecord('card:missing:de-en')).toBeUndefined();
			second.close();
		});

		it('keeps a verb forms record', async () => {
			const store = await makeHandle().open();
			const record = cardRecord('gehen', { key: 'card:gehen:forms', direction: 'forms' });

			await store.putRecord(record);

			expect(await store.getRecord(record.key)).toEqual(record);
			store.close();
		});

		it('lists all records', async () => {
			const store = await makeHandle().open();
			await store.putRecord(cardRecord('essen'));
			await store.putRecord(cardRecord('trinken'));

			const records = await store.listRecords();

			expect(records.map((r) => r.itemId).sort()).toEqual(['essen', 'trinken']);
			store.close();
		});

		it('writes several records at once, kept after reopen', async () => {
			const handle = makeHandle();
			const essen = cardRecord('essen');
			const trinken = cardRecord('trinken');
			const first = await handle.open();
			await first.putRecords([essen, trinken]);
			first.close();

			const second = await handle.open();

			expect(await second.getRecord(essen.key)).toEqual(essen);
			expect(await second.getRecord(trinken.key)).toEqual(trinken);
			second.close();
		});

		it('stores none of several records when one is bad', async () => {
			const store = await makeHandle().open();
			const bad = cardRecord('trinken', { schedule: { due: new Date() } as never });

			await expect(store.putRecords([cardRecord('essen'), bad])).rejects.toThrow();

			expect(await store.listRecords()).toEqual([]);
			store.close();
		});

		it('saves a review: the record and one log entry, kept after reopen', async () => {
			const handle = makeHandle();
			const record = cardRecord('essen');
			const entry = { key: record.key, at: 5000, grade: 'good' } as const;
			const first = await handle.open();
			await first.saveReview({ record, entry });
			first.close();

			const second = await handle.open();

			expect(await second.getRecord(record.key)).toEqual(record);
			expect(await second.listReviewLog()).toEqual([entry]);
			second.close();
		});

		it('leaves nothing behind when saving a review fails', async () => {
			const store = await makeHandle().open();
			const record = cardRecord('essen');
			const entry = { key: record.key, at: (() => 0) as unknown as number, grade: 'good' } as const;

			await expect(store.saveReview({ record, entry })).rejects.toThrow();

			expect(await store.getRecord(record.key)).toBeUndefined();
			expect(await store.listReviewLog()).toEqual([]);
			store.close();
		});

		it('rejects a review with a bad log entry and stores neither', async () => {
			const store = await makeHandle().open();
			const record = cardRecord('essen');
			const entry = { key: record.key, at: 5000, grade: 'perfect' as never };

			await expect(store.saveReview({ record, entry })).rejects.toThrow();

			expect(await store.getRecord(record.key)).toBeUndefined();
			expect(await store.listReviewLog()).toEqual([]);
			store.close();
		});

		it('logs a review with no record, kept after reopen', async () => {
			const handle = makeHandle();
			const entry = { key: 'gender:brot', at: 5000, grade: 'again' } as const;
			const first = await handle.open();
			await first.logReview(entry);
			first.close();

			const second = await handle.open();

			expect(await second.listReviewLog()).toEqual([entry]);
			expect(await second.listRecords()).toEqual([]);
			second.close();
		});

		it('rejects a bad entry logged on its own', async () => {
			const store = await makeHandle().open();

			await expect(
				store.logReview({ key: 'gender:brot', at: 5000, grade: 'perfect' as never })
			).rejects.toThrow();

			expect(await store.listReviewLog()).toEqual([]);
			store.close();
		});

		it('guard: imports an export holding an entry with no record', async () => {
			const entry = { key: 'gender:brot', at: 5000, grade: 'good' } as const;
			const source = await makeHandle().open();
			await source.logReview(entry);
			const data = await source.exportData('2026-01-01T00:00:00.000Z');
			source.close();

			const target = await makeHandle().open();
			await target.replaceAll(data);

			expect(await target.listReviewLog()).toEqual([entry]);
			target.close();
		});

		it('keeps the chosen level and rejects an unknown one', async () => {
			const handle = makeHandle();
			const first = await handle.open();
			expect(await first.getLevel()).toBeNull();
			await first.setLevel('B1');
			first.close();

			const second = await handle.open();

			expect(await second.getLevel()).toBe('B1');
			await expect(second.setLevel('C1' as Level)).rejects.toThrow();
			expect(await second.getLevel()).toBe('B1');
			second.close();
		});

		it('exports the level, records and log without ids', async () => {
			const store = await makeHandle().open();
			const record = cardRecord('essen');
			const entry = { key: record.key, at: 5000, grade: 'good' } as const;
			await store.saveReview({ record, entry });
			await store.setLevel('A2');

			const data = await store.exportData('2026-01-01T00:00:00.000Z');

			expect(data).toEqual({
				schemaVersion: 3,
				exportedAt: '2026-01-01T00:00:00.000Z',
				settings: { level: 'A2', newPerDay: DEFAULT_LIMITS },
				records: [record],
				reviewLog: [entry]
			});
			store.close();
		});

		describe('replaceAll', () => {
			const exportedAt = '2026-01-01T00:00:00.000Z';

			it('makes the store equal to the imported data and drops what was there', async () => {
				const source = await makeHandle().open();
				const record = cardRecord('essen');
				await source.saveReview({ record, entry: { key: record.key, at: 1, grade: 'good' } });
				await source.setLevel('A2');
				await source.setLimit('cards', 20);
				await source.setLimit('points', 3);
				const data = await source.exportData(exportedAt);
				source.close();

				const target = await makeHandle().open();
				const old = cardRecord('trinken');
				await target.saveReview({ record: old, entry: { key: old.key, at: 2, grade: 'again' } });
				await target.setLevel('B2');
				await target.setLimit('cards', 30);
				await target.setLimit('points', 10);
				await target.replaceAll(data);

				expect(await target.getLimits()).toEqual({ cards: 20, points: 3 });
				expect(await target.exportData(exportedAt)).toEqual(data);
				expect(await target.getRecord(old.key)).toBeUndefined();
				target.close();
			});

			it('keeps the old data when the replace fails part-way', async () => {
				const store = await makeHandle().open();
				const old = cardRecord('trinken');
				await store.saveReview({ record: old, entry: { key: old.key, at: 2, grade: 'again' } });
				const before = await store.exportData(exportedAt);
				const broken = {
					...before,
					records: [cardRecord('essen')],
					reviewLog: [
						{ key: 'card:essen:de-en', at: (() => 0) as unknown as number, grade: 'good' as const }
					]
				};

				await expect(store.replaceAll(broken)).rejects.toThrow();

				expect(await store.exportData(exportedAt)).toEqual(before);
				store.close();
			});

			it('clears the level when the import has none', async () => {
				const empty = await makeHandle().open();
				const data = await empty.exportData(exportedAt);
				empty.close();

				const target = await makeHandle().open();
				await target.setLevel('B2');
				await target.replaceAll(data);

				expect(await target.getLevel()).toBeNull();
				target.close();
			});
		});

		describe('last export time', () => {
			it('is null by default and kept after reopen', async () => {
				const handle = makeHandle();
				const first = await handle.open();
				expect(await first.getLastExportAt()).toBeNull();
				await first.setLastExportAt(123);
				first.close();

				const second = await handle.open();

				expect(await second.getLastExportAt()).toBe(123);
				second.close();
			});

			it('is not part of the export and survives a replace', async () => {
				const store = await makeHandle().open();
				await store.setLastExportAt(123);
				const data = await store.exportData('2026-01-01T00:00:00.000Z');

				await store.replaceAll(data);

				expect(JSON.stringify(data)).not.toContain('123');
				expect(await store.getLastExportAt()).toBe(123);
				store.close();
			});
		});

		describe('allowance', () => {
			const granted = { day: '2099-01-01', cards: 777, points: 5 };

			it('is null by default and kept after reopen', async () => {
				const handle = makeHandle();
				const first = await handle.open();
				expect(await first.getAllowance()).toBeNull();
				await first.setAllowance(granted);
				first.close();

				const second = await handle.open();

				expect(await second.getAllowance()).toEqual(granted);
				second.close();
			});

			it('is not part of the export and survives a replace', async () => {
				const store = await makeHandle().open();
				await store.setAllowance(granted);
				const data = await store.exportData('2026-01-01T00:00:00.000Z');

				await store.replaceAll(data);

				expect(JSON.stringify(data)).not.toContain('777');
				expect(await store.getAllowance()).toEqual(granted);
				store.close();
			});
		});

		describe('daily limits', () => {
			it('are the defaults in a new store', async () => {
				const store = await makeHandle().open();

				expect(await store.getLimits()).toEqual(DEFAULT_LIMITS);
				store.close();
			});

			it('are set one at a time and kept after reopen', async () => {
				const handle = makeHandle();
				const first = await handle.open();
				await first.setLimit('cards', 20);
				first.close();

				const second = await handle.open();

				expect(await second.getLimits()).toEqual({ cards: 20, points: DEFAULT_LIMITS.points });
				await second.setLimit('points', 0);
				expect(await second.getLimits()).toEqual({ cards: 20, points: 0 });
				second.close();
			});

			it('reject a number that is not a whole count', async () => {
				const store = await makeHandle().open();

				await expect(store.setLimit('cards', -1)).rejects.toThrow();
				await expect(store.setLimit('points', 1.5)).rejects.toThrow();
				expect(await store.getLimits()).toEqual(DEFAULT_LIMITS);
				store.close();
			});
		});

		describe('countSkippedRecords', () => {
			it('is 0 for a new store and after valid puts', async () => {
				const store = await makeHandle().open();
				expect(await store.countSkippedRecords()).toBe(0);

				await store.putRecord(cardRecord('essen'));

				expect(await store.countSkippedRecords()).toBe(0);
				store.close();
			});
		});

		describe('hasProgress', () => {
			it('is false for a new store, even with a level', async () => {
				const store = await makeHandle().open();
				expect(await store.hasProgress()).toBe(false);

				await store.setLevel('A1');

				expect(await store.hasProgress()).toBe(false);
				store.close();
			});

			it('is true after a record is put', async () => {
				const store = await makeHandle().open();
				await store.putRecord(cardRecord('essen'));

				expect(await store.hasProgress()).toBe(true);
				store.close();
			});

			it('is true after a review is saved', async () => {
				const store = await makeHandle().open();
				const record = cardRecord('essen');
				await store.saveReview({ record, entry: { key: record.key, at: 1, grade: 'good' } });

				expect(await store.hasProgress()).toBe(true);
				store.close();
			});
		});

		it.each([
			['a key that does not match its fields', cardRecord('essen', { key: 'card:trinken:de-en' })],
			[
				'a card without a direction',
				cardRecord('essen', { key: 'card:essen:undefined', direction: undefined })
			],
			[
				'a point with a direction',
				cardRecord('dativ', { key: 'point:dativ', kind: 'point', direction: 'de-en' })
			],
			[
				'a schedule containing a Date',
				cardRecord('essen', { schedule: { due: new Date() } as never })
			]
		])('rejects %s', async (_label, record) => {
			const store = await makeHandle().open();

			await expect(store.putRecord(record)).rejects.toThrow();

			expect(await store.getRecord(record.key)).toBeUndefined();
			store.close();
		});
	});
}

export function runSyncDocumentContract(name: string, makeHandle: () => StoreHandle) {
	describe(`${name} sync document contract`, () => {
		it('is empty, with no time of change, for a new store', async () => {
			const store = await makeHandle().open();

			expect(await store.syncDocument()).toEqual({
				format: 1,
				changedAt: { level: null, cards: null, points: null },
				progress: {
					schemaVersion: CURRENT_SCHEMA_VERSION,
					settings: { level: null, newPerDay: { cards: 0, points: 0 } },
					records: [],
					reviewLog: []
				}
			});
			store.close();
		});

		it('holds the records, the log and the settings', async () => {
			const store = await makeHandle().open();
			const record = cardRecord('essen');
			const entry = { key: record.key, at: 5000, grade: 'good' } as const;
			await store.saveReview({ record, entry });
			await store.setLevel('A2');
			await store.setLimit('cards', 20);
			await store.setLimit('points', 3);

			const { progress } = await store.syncDocument();

			expect(progress.records).toEqual([record]);
			expect(progress.reviewLog).toEqual([entry]);
			expect(progress.settings).toEqual({ level: 'A2', newPerDay: { cards: 20, points: 3 } });
			store.close();
		});
	});
}

export function runSyncStateContract(name: string, makeHandle: () => StoreHandle) {
	describe(`${name} sync state contract`, () => {
		const CODE = '0123456789ABCDEF';
		const OTHER = 'FEDCBA9876543210';

		it('has no code and no last sync at first', async () => {
			const store = await makeHandle().open();

			expect(await store.getSyncCode()).toBeNull();
			expect(await store.getLastSyncAt()).toBeNull();
			store.close();
		});

		it('keeps both after a reopen and an import', async () => {
			const handle = makeHandle();
			const first = await handle.open();
			expect(await first.setSyncCode(CODE)).toBe(true);
			await first.setLastSyncAt(500, CODE);
			await first.replaceAll(await first.exportData('2026-01-01T00:00:00.000Z'));
			first.close();

			const second = await handle.open();

			expect(await second.getSyncCode()).toBe(CODE);
			expect(await second.getLastSyncAt()).toBe(500);
			second.close();
		});

		it('can be cleared', async () => {
			const store = await makeHandle().open();
			await store.setSyncCode(CODE);
			await store.setLastSyncAt(500, CODE);

			await store.clearSyncCode();

			expect(await store.getSyncCode()).toBeNull();
			expect(await store.getLastSyncAt()).toBeNull();
			store.close();
		});

		it('is in neither the export nor the sync document', async () => {
			const store = await makeHandle().open();
			await store.setSyncCode(CODE);
			await store.setLastSyncAt(500, CODE);

			const data = await store.exportData('2026-01-01T00:00:00.000Z');
			const document = await store.syncDocument();

			expect(JSON.stringify([data, document])).not.toContain(CODE);
			expect(JSON.stringify([data, document])).not.toContain('500');
			store.close();
		});

		it('does not replace a stored code', async () => {
			const store = await makeHandle().open();
			await store.setSyncCode(CODE);

			expect(await store.setSyncCode(OTHER)).toBe(false);
			expect(await store.getSyncCode()).toBe(CODE);
			store.close();
		});

		it('records a sync only for the code still stored', async () => {
			const store = await makeHandle().open();
			await store.setLastSyncAt(100, CODE);
			expect(await store.getLastSyncAt()).toBeNull();
			await store.setSyncCode(CODE);

			await store.setLastSyncAt(200, OTHER);

			expect(await store.getLastSyncAt()).toBeNull();
			store.close();
		});
	});
}

export function runMergeContract(name: string, makeHandle: () => StoreHandle) {
	describe(`${name} merge contract`, () => {
		const CODE = '0123456789ABCDEF';
		const entry = { key: 'card:essen:de-en', at: 5, grade: 'good' } as const;

		/** The document of a store holding these records and this level. */
		async function remoteDocument(records: ProgressRecord[], level: Level | null = null) {
			const other = await makeHandle().open();
			for (const record of records) await other.putRecord(record);
			if (level !== null) await other.setLevel(level);
			const document = await other.syncDocument();
			other.close();
			return document;
		}

		it('writes what the server has, and returns the document that results', async () => {
			const remote = await remoteDocument([cardRecord('essen')], 'B1');
			remote.progress.reviewLog.push(entry);
			const store = await makeHandle().open();
			await store.setSyncCode(CODE);
			await store.putRecord(cardRecord('trinken'));

			const result = await store.mergeDocument(remote, CODE);

			expect(result?.changed).toBe(true);
			expect(result?.document).toEqual(await store.syncDocument());
			expect((await store.listRecords()).map((r) => r.itemId).sort()).toEqual(['essen', 'trinken']);
			expect(await store.listReviewLog()).toEqual([entry]);
			expect(await store.getLevel()).toBe('B1');
			expect(result?.document.changedAt).toEqual(remote.changedAt);
			store.close();
		});

		it('says when nothing came in', async () => {
			const store = await makeHandle().open();
			await store.putRecord(cardRecord('essen'));

			const result = await store.mergeDocument(await store.syncDocument(), null);

			expect(result?.changed).toBe(false);
			store.close();
		});

		it('returns a document that an import straight after does not change', async () => {
			const remote = await remoteDocument([cardRecord('essen')]);
			const store = await makeHandle().open();
			const empty = await store.exportData('2026-01-01T00:00:00.000Z');

			const merging = store.mergeDocument(remote, null);
			const importing = store.replaceAll(empty);
			const result = await merging;
			await importing;

			expect(result?.document.progress.records).toEqual([cardRecord('essen')]);
			store.close();
		});

		it.each([
			['another code is stored', 'FEDCBA9876543210', CODE],
			['the code was cleared', null, CODE],
			['a code was stored while joining', CODE, null]
		])('does nothing, and says so, when %s', async (_name, stored, expected) => {
			const remote = await remoteDocument([cardRecord('essen')], 'B1');
			const store = await makeHandle().open();
			if (stored !== null) await store.setSyncCode(stored);

			expect(await store.mergeDocument(remote, expected)).toBeNull();
			expect(await store.listRecords()).toEqual([]);
			expect(await store.getLevel()).toBeNull();
			store.close();
		});

		it('leaves the store as it was when it fails part-way', async () => {
			const remote = await remoteDocument([cardRecord('essen')], 'B1');
			// A function cannot be stored, so the second write fails after the first.
			remote.progress.reviewLog.push({ ...entry, at: (() => 0) as unknown as number });
			const store = await makeHandle().open();

			await expect(store.mergeDocument(remote, null)).rejects.toThrow();

			expect(await store.listRecords()).toEqual([]);
			expect(await store.listReviewLog()).toEqual([]);
			expect(await store.getLevel()).toBeNull();
			store.close();
		});

		it('keeps the date of the last export and the extra items of today', async () => {
			const remote = await remoteDocument([cardRecord('essen')]);
			const store = await makeHandle().open();
			await store.setLastExportAt(700);
			await store.setAllowance({ day: '2026-01-01', cards: 10, points: 0 });

			await store.mergeDocument(remote, null);

			expect(await store.getLastExportAt()).toBe(700);
			expect(await store.getAllowance()).toEqual({ day: '2026-01-01', cards: 10, points: 0 });
			store.close();
		});
	});
}
