import 'fake-indexeddb/auto';
import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { parseExport } from '#lib/progress/export.ts';
import { openProgressStore } from '#lib/progress/idb-store.ts';
import { cardRecord, runProgressStoreContract } from '#lib/progress/store.contract.ts';

const newName = () => `progress-${randomUUID()}`;

runProgressStoreContract('IndexedDB store', () => {
	const name = newName();
	return { open: () => openProgressStore({ name }) };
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
