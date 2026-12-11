import { describe, expect, it } from 'vitest';
import type { ProgressRecord } from '#lib/progress/schema.ts';
import { recordKey } from '#lib/progress/schema.ts';
import type { ProgressStore } from '#lib/progress/store.ts';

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
	});
}
