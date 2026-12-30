import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS, parseExport } from '#lib/progress/export.ts';
import { CURRENT_SCHEMA_VERSION, type ProgressExport } from '#lib/progress/schema.ts';
import { cardRecord } from '#lib/progress/store.contract.ts';
import { parseSchedule } from '#lib/scheduling/schedule.ts';

const valid: ProgressExport = {
	schemaVersion: 3,
	exportedAt: '2026-01-01T00:00:00.000Z',
	settings: { level: 'A2', newPerDay: { cards: 10, points: 5 } },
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
		},
		1: MIGRATIONS[1]!,
		2: MIGRATIONS[2]!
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
		[
			'a version above the current one',
			{ ...valid, schemaVersion: CURRENT_SCHEMA_VERSION + 1 },
			migrations
		],
		['a missing version', { ...valid, schemaVersion: undefined }, migrations],
		['a non-integer version', { ...valid, schemaVersion: 0.5 }, migrations],
		['an older version with no migration step', old, {}]
	])('rejects %s', (_label, file, steps) => {
		expect(parseExport(JSON.stringify(file), steps).ok).toBe(false);
	});
});

describe('parseExport', () => {
	it('says that a newer backup needs a newer app', () => {
		const newer = { ...valid, schemaVersion: CURRENT_SCHEMA_VERSION + 1, more: true };

		expect(parseExport(JSON.stringify(newer))).toEqual({
			ok: false,
			error:
				'The file was made by a newer version of the app. Close every window of this app, open it again and import the file again.'
		});
	});

	it('accepts a valid export', () => {
		expect(parseExport(JSON.stringify(valid))).toEqual({ ok: true, data: valid });
	});

	it('gives a version 1 backup the limits of the time, 10 and 5', () => {
		const old = { ...valid, schemaVersion: 1, settings: { level: 'A2' } };

		expect(parseExport(JSON.stringify(old))).toEqual({ ok: true, data: valid });
	});

	it('reads a version 2 backup as version 3', () => {
		const old = { ...valid, schemaVersion: 2 };

		expect(parseExport(JSON.stringify(old))).toEqual({ ok: true, data: valid });
	});

	it('takes a verb forms record', () => {
		const forms = cardRecord('gehen', { key: 'card:gehen:forms', direction: 'forms' });
		const file = { ...valid, records: [forms] };

		expect(parseExport(JSON.stringify(file))).toEqual({ ok: true, data: file });
	});

	it('keeps the limits a backup holds', () => {
		const file = { ...valid, settings: { level: 'A2', newPerDay: { cards: 20, points: 3 } } };

		expect(parseExport(JSON.stringify(file))).toEqual({ ok: true, data: file });
	});

	it.each([
		['text that is not JSON', 'not json'],
		['a file holding null', 'null'],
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

// One sample per version, as a backup of that version was written. All hold the same learner data.
describe('backups of every version', () => {
	const versions = Array.from({ length: CURRENT_SCHEMA_VERSION }, (_, i) => i + 1);

	/** What a learner would miss. `'unreadable'` is a schedule that would count as new. */
	const held = ({ settings, records, reviewLog }: ProgressExport) => ({
		level: settings.level,
		newPerDay: settings.newPerDay,
		records: records.map(({ key, suspended, schedule }) => {
			if (Object.keys(schedule).length === 0) return { key, suspended, schedule: null };
			const read = parseSchedule(schedule);
			return {
				key,
				suspended,
				schedule: read
					? { dueAt: read.dueAt.toISOString(), reps: read.reps, stability: read.stability }
					: 'unreadable'
			};
		}),
		reviewLog
	});

	const learner = {
		level: 'B1',
		newPerDay: { cards: 10, points: 5 },
		records: [
			{
				key: 'card:essen:de-en',
				suspended: false,
				schedule: { dueAt: '2026-01-02T09:10:00.000Z', reps: 1, stability: 2.3065 }
			},
			{
				key: 'point:sein-present',
				suspended: false,
				schedule: { dueAt: '2026-01-02T09:15:00.000Z', reps: 1, stability: 2.3065 }
			},
			{ key: 'card:trinken:en-de', suspended: true, schedule: null }
		],
		reviewLog: [
			{ key: 'card:essen:de-en', at: Date.parse('2026-01-02T09:00:00Z'), grade: 'good' },
			{ key: 'point:sein-present', at: Date.parse('2026-01-02T09:05:00Z'), grade: 'good' }
		]
	};

	it.each(versions)('imports a version %i backup whole', (version) => {
		const text = readFileSync(
			join(import.meta.dirname, 'export-samples', `v${version}.json`),
			'utf8'
		);
		expect(JSON.parse(text).schemaVersion).toBe(version);

		const result = parseExport(text);

		expect(result.ok && held(result.data)).toEqual(learner);
	});
});
