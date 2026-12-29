import 'fake-indexeddb/auto';
import { forceCloseDatabase } from 'fake-indexeddb';
import { randomUUID } from 'node:crypto';
import { deleteDB, openDB } from 'idb';
import { describe, expect, it, vi } from 'vitest';
import { parseExport } from '#lib/progress/export.ts';
import { openProgressStore } from '#lib/progress/idb-store.ts';
import type { ProgressStore } from '#lib/progress/store.ts';
import {
	cardRecord,
	runMergeContract,
	runProgressStoreContract,
	runSyncDocumentContract,
	runSyncStateContract
} from '#lib/progress/store.contract.ts';

const newName = () => `progress-${randomUUID()}`;

runProgressStoreContract('IndexedDB store', () => {
	const name = newName();
	return { open: () => openProgressStore({ name }) };
});

runSyncDocumentContract('IndexedDB store', () => {
	const name = newName();
	return { open: () => openProgressStore({ name }) };
});

runSyncStateContract('IndexedDB store', () => {
	const name = newName();
	return { open: () => openProgressStore({ name }) };
});

runMergeContract('IndexedDB store', () => {
	const name = newName();
	return { open: () => openProgressStore({ name }) };
});

describe('damaged settings in the sync document', () => {
	it('have no time of change and a fixed value', async () => {
		const name = newName();
		const store = await openProgressStore({ name });
		const raw = await openDB(name);
		await raw.put('settings', 'C9', 'level');
		await raw.put('settings', -1, 'newCardsPerDay');
		await raw.put('settings', 'many', 'newPointsPerDay');
		raw.close();
		await store.putRecord(cardRecord('essen'));

		const document = await store.syncDocument();

		expect(document.changedAt).toEqual({ level: null, cards: null, points: null });
		expect(document.progress.settings).toEqual({
			level: null,
			newPerDay: { cards: 0, points: 0 }
		});
		store.close();
	});

	it('have a time of 0 when they were stored before times were kept', async () => {
		const name = newName();
		const store = await openProgressStore({ name });
		const raw = await openDB(name);
		await raw.put('settings', 'B1', 'level');
		await raw.put('settings', 5, 'newCardsPerDay');
		raw.close();

		const document = await store.syncDocument();

		expect(document.changedAt).toEqual({ level: 0, cards: 0, points: null });
		store.close();
	});

	it('leave out a damaged row', async () => {
		const name = newName();
		const store = await openProgressStore({ name });
		const raw = await openDB(name);
		await raw.put('records', { key: 'card:x:de-en' });
		await raw.add('reviewLog', { key: 'x' });
		raw.close();

		const { progress } = await store.syncDocument();

		expect(progress).toMatchObject({ records: [], reviewLog: [] });
		store.close();
	});
});

describe('export as text', () => {
	it('survives JSON text and restores into a fresh store', async () => {
		const exportedAt = '2026-01-01T00:00:00.000Z';
		const source = await openProgressStore({ name: newName() });
		const record = cardRecord('essen', {
			schedule: { due: '2026-02-01T00:00:00.000Z', n: [1, { a: null }] }
		});
		await source.saveReview({ record, entry: { key: record.key, at: 1, grade: 'easy' } });
		await source.setLevel('B1');
		const original = await source.exportData(exportedAt);
		source.close();

		const parsed = parseExport(JSON.stringify(original));
		const target = await openProgressStore({ name: newName() });
		if (parsed.ok) await target.replaceAll(parsed.data);

		expect(parsed.ok).toBe(true);
		expect(await target.exportData(exportedAt)).toEqual(original);
		target.close();
	});
});

describe('a version 1 database', () => {
	it('is upgraded to version 2 and keeps its rows', async () => {
		const name = newName();
		const old = await openDB(name, 1, {
			upgrade(database) {
				database.createObjectStore('records', { keyPath: 'key' });
				database.createObjectStore('reviewLog', { autoIncrement: true });
				database.createObjectStore('settings');
			}
		});
		await old.put('records', cardRecord('brot'));
		old.close();

		const store = await openProgressStore({ name });

		expect(await store.listRecords()).toEqual([cardRecord('brot')]);
		store.close();
		const raw = await openDB(name);
		expect(raw.version).toBe(2);
		raw.close();
	});
});

async function storeWithBadRow(name: string) {
	const first = await openProgressStore({ name });
	await first.putRecord(cardRecord('brot'));
	first.close();
	const raw = await openDB(name);
	await raw.put('records', cardRecord('essen', { key: 'card:trinken:de-en' }));
	raw.close();
	return openProgressStore({ name });
}

describe('a stored row that fails the record schema', () => {
	it('is left out of the list and reads as absent', async () => {
		const store = await storeWithBadRow(newName());

		expect((await store.listRecords()).map((record) => record.key)).toEqual([
			cardRecord('brot').key
		]);
		expect(await store.getRecord('card:trinken:de-en')).toBeUndefined();
		store.close();
	});

	it('is left out of an export, which still imports', async () => {
		const store = await storeWithBadRow(newName());

		const data = await store.exportData('2026-01-01T00:00:00.000Z');

		expect(data.records.map((record) => record.key)).toEqual([cardRecord('brot').key]);
		expect(parseExport(JSON.stringify(data)).ok).toBe(true);
		store.close();
	});

	it('is counted as skipped until a valid put replaces it', async () => {
		const store = await storeWithBadRow(newName());
		expect(await store.countSkippedRecords()).toBe(1);

		await store.putRecord(cardRecord('trinken'));

		expect(await store.countSkippedRecords()).toBe(0);
		store.close();
	});
});

const goodEntry = { key: cardRecord('brot').key, at: 1000, grade: 'good' } as const;

async function storeWithBadEntries(name: string, bad: unknown[]) {
	const first = await openProgressStore({ name });
	await first.saveReview({ record: cardRecord('brot'), entry: goodEntry });
	first.close();
	const raw = await openDB(name);
	for (const entry of bad) await raw.add('reviewLog', entry);
	raw.close();
	return openProgressStore({ name });
}

const damagedEntries = [
	{ ...goodEntry, at: 'yesterday' },
	{ at: 2000, grade: 'good' }
];

describe('a stored log entry that fails the entry schema', () => {
	it('is left out of the log', async () => {
		const store = await storeWithBadEntries(newName(), damagedEntries);

		expect(await store.listReviewLog()).toEqual([goodEntry]);
		store.close();
	});

	it('is left out of an export, which still imports', async () => {
		const store = await storeWithBadEntries(newName(), damagedEntries);

		const data = await store.exportData('2026-01-01T00:00:00.000Z');

		expect(data.reviewLog).toEqual([goodEntry]);
		expect(parseExport(JSON.stringify(data)).ok).toBe(true);
		store.close();
	});
});

describe('a stored log entry with a time out of range', () => {
	it('is left out of the log', async () => {
		const store = await storeWithBadEntries(newName(), [
			{ ...goodEntry, at: 1e20 },
			{ ...goodEntry, at: -1 }
		]);

		expect(await store.listReviewLog()).toEqual([goodEntry]);
		store.close();
	});
});

describe('a review whose log write fails', () => {
	it('stores neither the record nor the entry', async () => {
		const store = await openProgressStore({ name: newName() });
		const record = cardRecord('brot');
		const add = vi.spyOn(IDBObjectStore.prototype, 'add').mockImplementation(() => {
			throw new Error('add failed');
		});

		try {
			await expect(store.saveReview({ record, entry: goodEntry })).rejects.toThrow('add failed');
		} finally {
			add.mockRestore();
		}

		expect(await store.getRecord(record.key)).toBeUndefined();
		expect(await store.listReviewLog()).toEqual([]);
		store.close();
	});
});

describe('a write of several records whose second fails', () => {
	it('stores none of them', async () => {
		const store = await openProgressStore({ name: newName() });
		const put = IDBObjectStore.prototype.put;
		const spy = vi
			.spyOn(IDBObjectStore.prototype, 'put')
			.mockImplementationOnce(put)
			.mockThrowOnce(new Error('put failed'));

		try {
			await expect(store.putRecords([cardRecord('brot'), cardRecord('milch')])).rejects.toThrow(
				'put failed'
			);
		} finally {
			spy.mockRestore();
		}

		expect(await store.listRecords()).toEqual([]);
		store.close();
	});
});

describe('a malformed stored allowance', () => {
	it('reads as nothing granted', async () => {
		const name = newName();
		const first = await openProgressStore({ name });
		first.close();
		const raw = await openDB(name);
		await raw.put('settings', { day: 5, cards: 'many' }, 'allowance');
		raw.close();

		const store = await openProgressStore({ name });

		expect(await store.getAllowance()).toBeNull();
		store.close();
	});
});

describe('a malformed stored limit', () => {
	it('reads as the default', async () => {
		const name = newName();
		const first = await openProgressStore({ name });
		first.close();
		const raw = await openDB(name);
		await raw.put('settings', 'many', 'newCardsPerDay');
		await raw.put('settings', -3, 'newPointsPerDay');
		raw.close();

		const store = await openProgressStore({ name });

		expect(await store.getLimits()).toEqual({ cards: 10, points: 5 });
		store.close();
	});
});

describe('a connection that closes', () => {
	it('reopens after the database is deleted', async () => {
		const name = newName();
		const store = await openProgressStore({ name });
		await deleteDB(name);

		await store.setLevel('B1');

		expect(await store.getLevel()).toBe('B1');
		store.close();
	});

	it('is reopened once for calls made together', async () => {
		const name = newName();
		const store = await openProgressStore({ name });
		await deleteDB(name);
		const open = vi.spyOn(indexedDB, 'open');

		try {
			await Promise.all([store.listRecords(), store.listReviewLog(), store.getAllowance()]);
			expect(open).toHaveBeenCalledTimes(1);
		} finally {
			open.mockRestore();
			store.close();
		}
	});

	it('is not closed ahead of a save already asked for', async () => {
		const store = await openProgressStore({ name: newName() });

		const saved = store.setLevel('B1');
		store.close();

		await expect(saved).resolves.toBeUndefined();
	});

	it('tries again after a reopen that failed', async () => {
		const name = newName();
		const store = await openProgressStore({ name });
		await deleteDB(name);
		(await openDB(name, 99)).close();
		await expect(store.getLevel()).rejects.toMatchObject({ name: 'VersionError' });
		await deleteDB(name);

		await expect(store.getLevel()).resolves.toBeNull();
		store.close();
	});

	it.each([
		['with a connection open', false],
		['with its connection lost', true]
	])('stays closed when closed %s', async (_, deleted) => {
		const name = newName();
		const store = await openProgressStore({ name });
		if (deleted) await deleteDB(name);

		store.close();

		await expect(store.getLevel()).rejects.toThrow('Progress store is closed');
	});

	it('leaves no unhandled rejection when closed during a reopen that fails', async () => {
		const name = newName();
		const store = await openProgressStore({ name });
		await deleteDB(name);
		(await openDB(name, 99)).close();

		const read = store.getLevel();
		store.close();

		await expect(read).rejects.toMatchObject({ name: 'VersionError' });
	});

	it('reopens after the browser closes it', async () => {
		const open = vi.spyOn(indexedDB, 'open');
		try {
			const store = await openProgressStore({ name: newName() });
			await store.setLevel('B1');
			const request = open.mock.results[0]!.value as IDBOpenDBRequest;
			// The package types this parameter as the database class; it takes a connection.
			forceCloseDatabase(request.result as never);

			await expect(store.getLevel()).resolves.toBe('B1');
			store.close();
		} finally {
			open.mockRestore();
		}
	});
});

describe('the time of a settings change', () => {
	const openAt = (name: string, at: { now: number }) =>
		openProgressStore({ name, clock: { now: () => at.now } });

	it('is when the level and each limit were last set', async () => {
		const at = { now: 100 };
		const store = await openAt(newName(), at);
		await store.setLevel('A1');
		at.now = 200;
		await store.setLimit('cards', 5);
		at.now = 300;
		await store.setLimit('points', 3);
		at.now = 400;
		await store.setLevel('B1');

		expect((await store.syncDocument()).changedAt).toEqual({
			level: 400,
			cards: 200,
			points: 300
		});
		store.close();
	});

	it('is 0 again after an import, and null for a level the import removes', async () => {
		const at = { now: 100 };
		const store = await openAt(newName(), at);
		await store.setLevel('A1');
		await store.setLimit('cards', 5);
		await store.setLimit('points', 3);
		const data = await store.exportData('2026-01-01T00:00:00.000Z');

		await store.replaceAll(data);
		expect((await store.syncDocument()).changedAt).toEqual({ level: 0, cards: 0, points: 0 });

		await store.replaceAll({ ...data, settings: { ...data.settings, level: null } });
		expect((await store.syncDocument()).changedAt.level).toBeNull();
		store.close();
	});

	it('is not exported', async () => {
		const store = await openAt(newName(), { now: 100 });
		await store.setLevel('A1');

		const data = await store.exportData('2026-01-01T00:00:00.000Z');

		expect(data.settings).toEqual({ level: 'A1', newPerDay: { cards: 10, points: 5 } });
		expect(Object.keys(data)).toEqual([
			'schemaVersion',
			'exportedAt',
			'settings',
			'records',
			'reviewLog'
		]);
		store.close();
	});
});

describe('onWrite', () => {
	const record = cardRecord('essen');
	const entry = { key: record.key, at: 1, grade: 'good' } as const;

	async function watched() {
		const onWrite = vi.fn();
		const store = await openProgressStore({ name: newName(), onWrite });
		return { store, onWrite };
	}

	it.each<[string, (store: ProgressStore) => Promise<unknown>]>([
		['putRecord', (store) => store.putRecord(record)],
		['putRecords', (store) => store.putRecords([record])],
		['saveReview', (store) => store.saveReview({ record, entry })],
		['logReview', (store) => store.logReview(entry)],
		[
			'replaceAll',
			async (store) => store.replaceAll(await store.exportData('2026-01-01T00:00:00.000Z'))
		],
		['setLevel', (store) => store.setLevel('A1')],
		['setLimit', (store) => store.setLimit('cards', 5)]
	])('runs after %s', async (_name, write) => {
		const { store, onWrite } = await watched();

		await write(store);

		expect(onWrite).toHaveBeenCalledOnce();
		store.close();
	});

	it.each<[string, (store: ProgressStore) => Promise<unknown>]>([
		['mergeDocument', async (store) => store.mergeDocument(await store.syncDocument(), null)],
		['putRecords of nothing', (store) => store.putRecords([])],
		['setAllowance', (store) => store.setAllowance({ day: '2026-01-01', cards: 1, points: 0 })],
		['setLastExportAt', (store) => store.setLastExportAt(1)],
		['setSyncCode', (store) => store.setSyncCode('0123456789ABCDEF')],
		['setLastSyncAt', (store) => store.setLastSyncAt(1, '0123456789ABCDEF')],
		['clearSyncCode', (store) => store.clearSyncCode()],
		['a failed write', (store) => store.setLimit('cards', -1).catch(() => {})]
	])('does not run after %s', async (_name, act) => {
		const { store, onWrite } = await watched();

		await act(store);

		expect(onWrite).not.toHaveBeenCalled();
		store.close();
	});
});
