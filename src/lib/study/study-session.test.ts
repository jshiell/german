import 'fake-indexeddb/auto';
import { randomUUID } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { openProgressStore } from '#lib/progress/idb-store.ts';
import { cardRecord } from '#lib/progress/store.contract.ts';
import type { ProgressStore } from '#lib/progress/store.ts';
import { createStudySession } from '#lib/study/study-session.svelte.ts';
import { fixedClock } from '#lib/time/clock.ts';

const NOW = Date.UTC(2026, 5, 15, 12);

interface Item {
	key: string;
}

async function freshStore(): Promise<ProgressStore> {
	return openProgressStore({ name: `study-${randomUUID()}` });
}

function setup(overrides: Partial<Parameters<typeof createStudySession<Item>>[0]> = {}) {
	const queueFor = vi.fn((): Item[] => [{ key: 'a' }, { key: 'b' }]);
	const openStore = vi.fn(freshStore);
	const session = createStudySession<Item>({
		kind: 'cards',
		queueFor,
		openStore,
		clock: fixedClock(NOW),
		...overrides
	});
	return { session, queueFor, openStore };
}

describe('start', () => {
	it('opens nothing until start() is called', () => {
		const { openStore } = setup();
		expect(openStore).not.toHaveBeenCalled();
	});

	it('loads a session from the queue and exposes the stored records', async () => {
		const store = await freshStore();
		const record = cardRecord('essen');
		await store.putRecord(record);
		const { session, queueFor } = setup({ openStore: async () => store });

		await session.start();

		expect(session.session?.queue).toEqual([{ key: 'a' }, { key: 'b' }]);
		expect(session.records).toEqual([record]);
		expect(queueFor).toHaveBeenCalledWith({ records: [record], log: [], now: NOW, extra: 0 });
		expect(session.storeError).toBeNull();
	});
});
