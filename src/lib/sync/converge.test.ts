import 'fake-indexeddb/auto';
import { randomUUID } from 'node:crypto';
import { openDB } from 'idb';
import { describe, expect, it } from 'vitest';
import { openProgressStore } from '#lib/progress/idb-store.ts';
import type { ProgressRecord } from '#lib/progress/schema.ts';
import { cardRecord } from '#lib/progress/store.contract.ts';
import { parseDocument, serialise } from '#lib/sync/document.ts';

interface Device {
	records?: ProgressRecord[];
	/** Rows put straight into the database, so that they can be damaged. */
	settings?: Record<string, unknown>;
	rows?: unknown[];
	log?: { key: string; at: number; grade: string }[];
}

async function device({ records = [], settings = {}, rows = [], log = [] }: Device) {
	const name = `progress-${randomUUID()}`;
	const store = await openProgressStore({ name });
	const raw = await openDB(name);
	for (const record of [...records, ...rows]) await raw.put('records', record);
	for (const entry of log) await raw.add('reviewLog', entry);
	for (const [key, value] of Object.entries(settings)) await raw.put('settings', value, key);
	raw.close();
	return store;
}

type Store = Awaited<ReturnType<typeof device>>;

/** One sync: merge what the server has, then give it the result. */
async function sync(store: Store, server: { text: string | null }) {
	if (server.text !== null) {
		const remote = parseDocument(server.text);
		if (!remote.ok) throw new Error(remote.error);
		const result = await store.mergeDocument(remote.document, null);
		server.text = serialise(result!.document);
	} else {
		server.text = serialise(await store.syncDocument());
	}
}

const schedule = (lastReviewAt: string | null, reps = 1) => ({
	cardId: 'c',
	stability: 1,
	difficulty: 5,
	state: 2,
	scheduleStatus: 'review',
	dueAt: '2026-03-01T00:00:00.000Z',
	lastReviewAt,
	reps,
	lapses: 0,
	scheduledDays: 1,
	learningStep: 0
});
const reviewed = schedule('2026-01-01T00:00:00.000Z');
const entry = { key: 'card:essen:de-en', at: 5, grade: 'good' };

const pairs: [string, Device, Device][] = [
	['repeated entries', { log: [entry, entry, entry] }, { log: [entry] }],
	[
		'equal times',
		{ records: [cardRecord('essen', { schedule: reviewed })], settings: { level: 'A1' } },
		{
			records: [cardRecord('essen', { schedule: { ...reviewed, reps: 2 }, suspended: true })],
			settings: { level: 'B1' }
		}
	],
	['a damaged level', { settings: { level: 'C9' } }, { settings: { level: 'A2' } }],
	['two damaged levels', { settings: { level: 'C9' } }, { settings: { level: 3 } }],
	[
		'a damaged record row',
		{ rows: [{ key: 'card:essen:de-en' }] },
		{ records: [cardRecord('essen')] }
	],
	['a damaged row with no counterpart', { rows: [{ key: 'card:x:de-en' }] }, {}],
	[
		'an unreadable schedule',
		{ records: [cardRecord('essen', { schedule: { junk: 1 } })] },
		{ records: [cardRecord('essen', { schedule: { junk: 2 } })] }
	],
	[
		'undated and never-set limits',
		{ settings: { newCardsPerDay: 20 } },
		{ settings: { newPointsPerDay: 3, newCardsPerDay: 5, cardLimitChangedAt: 9 } }
	],
	[
		'different key order',
		{ records: [cardRecord('essen', { schedule: { a: 1, b: { c: 2, d: 3 } } })] },
		{ records: [cardRecord('essen', { schedule: { b: { d: 3, c: 2 }, a: 1 } })] }
	],
	['nothing on one side', {}, { records: [cardRecord('essen')], log: [entry] }]
];

describe('two devices that sync in turn', () => {
	describe.each(pairs)('with %s', (_name, one, other) => {
		it.each([
			['the first', 0],
			['the second', 1]
		])('end with equal text when %s goes first', async (_who, first) => {
			const stores = [await device(one), await device(other)];
			const server = { text: null as string | null };
			const order = first === 0 ? stores : [...stores].reverse();

			for (const store of [...order, order[0]!]) await sync(store, server);

			const texts = await Promise.all(
				stores.map(async (store) => serialise(await store.syncDocument()))
			);
			expect(texts[0]).toBe(texts[1]);
			expect(texts[0]).toBe(server.text);
			for (const store of order) {
				const before = server.text;
				await sync(store, server);
				expect(server.text).toBe(before);
				expect(serialise(await store.syncDocument())).toBe(before);
			}
			for (const store of stores) store.close();
		});
	});
});
