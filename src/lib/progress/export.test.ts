import { describe, expect, it } from 'vitest';
import { parseExport } from '#lib/progress/export.ts';
import type { ProgressExport } from '#lib/progress/schema.ts';
import { cardRecord } from '#lib/progress/store.contract.ts';

const valid: ProgressExport = {
	schemaVersion: 1,
	exportedAt: '2026-01-01T00:00:00.000Z',
	settings: { level: 'A2' },
	records: [cardRecord('essen')],
	reviewLog: [{ key: 'card:essen:de-en', at: 1, grade: 'good' }]
};

describe('parseExport', () => {
	it('accepts a valid export', () => {
		expect(parseExport(JSON.stringify(valid))).toEqual({ ok: true, data: valid });
	});

	it.each([
		['text that is not JSON', 'not json'],
		['an unknown key', JSON.stringify({ ...valid, extra: 1 })],
		[
			'duplicate record keys',
			JSON.stringify({ ...valid, records: [cardRecord('essen'), cardRecord('essen')] })
		],
		[
			'a record whose key does not match its fields',
			JSON.stringify({ ...valid, records: [cardRecord('essen', { key: 'card:trinken:de-en' })] })
		],
		[
			'a card without a direction',
			JSON.stringify({
				...valid,
				records: [cardRecord('essen', { key: 'card:essen:undefined', direction: undefined })]
			})
		]
	])('rejects %s', (_label, text) => {
		const result = parseExport(text);

		expect(result.ok).toBe(false);
	});
});
