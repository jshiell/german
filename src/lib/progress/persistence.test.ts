import { describe, expect, it, vi } from 'vitest';
import { requestPersistence } from '#lib/progress/persistence.ts';

function storage(persisted: boolean, persist: () => Promise<boolean>) {
	return { persisted: () => Promise.resolve(persisted), persist } as unknown as StorageManager;
}

describe('requestPersistence', () => {
	it('is granted without asking when storage is already persistent', async () => {
		const persist = vi.fn();

		expect(await requestPersistence(storage(true, persist))).toBe('granted');
		expect(persist).not.toHaveBeenCalled();
	});

	it.each([
		['granted', () => Promise.resolve(true), 'granted'],
		['refused', () => Promise.resolve(false), 'denied'],
		['rejected', () => Promise.reject(new Error('no')), 'denied']
	])(
		'asks once when not yet persistent and the request is %s',
		async (_label, persist, expected) => {
			expect(await requestPersistence(storage(false, persist))).toBe(expected);
		}
	);

	it('is unsupported without a storage manager', async () => {
		expect(await requestPersistence(undefined)).toBe('unsupported');
	});
});
