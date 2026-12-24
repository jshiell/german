import { describe, expect, it } from 'vitest';
import { MIGRATIONS, parseExport } from '#lib/progress/export.ts';
import type { ProgressExport } from '#lib/progress/schema.ts';
import { cardRecord } from '#lib/progress/store.contract.ts';

const valid: ProgressExport = {
	schemaVersion: 1,
	exportedAt: '2026-01-01T00:00:00.000Z',
	settings: { level: 'A2' },
	records: [cardRecord('essen')],
	reviewLog: [{ key: 'card:essen:de-en', at: 1, grade: 'good' }]
};

describe('parseExport migrations', () => {
	// A synthetic version 0 shape: the level lived at the top, not under settings.
	const old = {
		schemaVersion: 0,
		exportedAt: valid.exportedAt,
		level: 'A2',
		records: valid.records,
		reviewLog: valid.reviewLog
	};
	const migrations = {
		0: (data: unknown) => {
			const { level, ...others } = data as { level: string };
			return { ...others, settings: { level } };
		}
	};

	it('migrates an older export to the current version', () => {
		expect(parseExport(JSON.stringify(old), migrations)).toEqual({ ok: true, data: valid });
	});

	it('uses the shared migration list when none is passed', () => {
		MIGRATIONS[0] = migrations[0];
		try {
			expect(parseExport(JSON.stringify(old))).toEqual({ ok: true, data: valid });
		} finally {
			delete MIGRATIONS[0];
		}
	});

	it.each([
		['a version above the current one', { ...valid, schemaVersion: 2 }, migrations],
		['a missing version', { ...valid, schemaVersion: undefined }, migrations],
		['a non-integer version', { ...valid, schemaVersion: 0.5 }, migrations],
		['an older version with no migration step', old, {}]
	])('rejects %s', (_label, file, steps) => {
		expect(parseExport(JSON.stringify(file), steps).ok).toBe(false);
	});
});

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
