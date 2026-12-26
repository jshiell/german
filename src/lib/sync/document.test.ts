import { describe, expect, it } from 'vitest';
import { CURRENT_SCHEMA_VERSION } from '#lib/progress/schema.ts';
import { cardRecord } from '#lib/progress/store.contract.ts';
import { parseDocument, serialise, type SyncDocument } from '#lib/sync/document.ts';

function document(overrides: Partial<SyncDocument['progress']> = {}): SyncDocument {
	return {
		format: 1,
		changedAt: { level: 1, cards: null, points: null },
		progress: {
			schemaVersion: CURRENT_SCHEMA_VERSION,
			settings: { level: 'A1', newPerDay: { cards: 0, points: 0 } },
			records: [],
			reviewLog: [],
			...overrides
		}
	};
}

describe('serialise', () => {
	it('gives equal text whatever the order of rows', () => {
		const records = [cardRecord('b'), cardRecord('a'), cardRecord('Z')];
		const entry = (key: string, at: number, grade: 'good' | 'again') => ({ key, at, grade });
		const reviewLog = [
			entry('b', 1, 'good'),
			entry('a', 2, 'good'),
			entry('a', 1, 'good'),
			entry('a', 1, 'again'),
			entry('Z', 9, 'good')
		];

		const forward = serialise(document({ records, reviewLog }));
		const backward = serialise(
			document({ records: records.toReversed(), reviewLog: reviewLog.toReversed() })
		);

		expect(forward).toBe(backward);
		expect(JSON.parse(forward).progress.records.map((r: { itemId: string }) => r.itemId)).toEqual([
			'Z',
			'a',
			'b'
		]);
	});

	it('gives equal text whatever the order of keys, nested ones included', () => {
		const one = cardRecord('a', { schedule: { n: [{ x: 1, y: 2 }], m: null } });
		const other = cardRecord('a', { schedule: { m: null, n: [{ y: 2, x: 1 }] } });
		const reordered = Object.fromEntries(Object.entries(other).reverse()) as typeof other;

		expect(serialise(document({ records: [one] }))).toBe(
			serialise(document({ records: [reordered] }))
		);
	});
});

describe('parseDocument', () => {
	const full = document({
		records: [cardRecord('a', { schedule: { n: [{ x: 1 }], m: null } })],
		reviewLog: [{ key: 'card:a:de-en', at: 1, grade: 'good' }]
	});
	const raw = () => JSON.parse(serialise(full));

	it('reads the text back to an equal document', () => {
		expect(parseDocument(serialise(full))).toEqual({ ok: true, document: full });
	});

	it('migrates one with an older export version', () => {
		const old = raw();
		old.progress.schemaVersion = 1;
		old.progress.settings = { level: 'A1' };

		const result = parseDocument(JSON.stringify(old));

		expect(result).toMatchObject({
			ok: true,
			document: {
				progress: {
					schemaVersion: CURRENT_SCHEMA_VERSION,
					settings: { newPerDay: { cards: 10, points: 5 } }
				}
			}
		});
	});

	const errorFor = (text: string) => {
		const result = parseDocument(text);
		return result.ok ? null : result.error;
	};

	it('says that a newer document needs a newer app', () => {
		const newerFormat = { ...raw(), format: 2, more: true };
		const newerSchema = raw();
		newerSchema.progress.schemaVersion = CURRENT_SCHEMA_VERSION + 1;
		newerSchema.progress.more = true;

		for (const newer of [newerFormat, newerSchema]) {
			expect(errorFor(JSON.stringify(newer))).toBe(
				'Another device has a newer version of the app. Close every window of this app and open it again.'
			);
		}
	});

	it.each([
		['not JSON', '{'],
		['not an object', 'null'],
		['no format', '{}'],
		['an unknown field', JSON.stringify({ ...raw(), more: 1 })],
		['no times', JSON.stringify({ ...raw(), changedAt: undefined })],
		['no progress', JSON.stringify({ ...raw(), progress: undefined })],
		['a bad record', JSON.stringify({ ...raw(), progress: { ...raw().progress, records: [{}] } })]
	])('says that a document with %s is damaged', (_name, text) => {
		expect(errorFor(text)).toBe(
			'The synced progress on the server is damaged. To sync again, stop syncing on every device and start with a new code.'
		);
	});
});
