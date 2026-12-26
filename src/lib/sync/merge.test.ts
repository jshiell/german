import { describe, expect, it } from 'vitest';
import { CURRENT_SCHEMA_VERSION, type ProgressRecord } from '#lib/progress/schema.ts';
import { cardRecord } from '#lib/progress/store.contract.ts';
import type { SyncDocument } from '#lib/sync/document.ts';
import { changesFrom } from '#lib/sync/merge.ts';

function document(overrides: Partial<SyncDocument['progress']> = {}): SyncDocument {
	return {
		format: 1,
		changedAt: { level: null, cards: null, points: null },
		progress: {
			schemaVersion: CURRENT_SCHEMA_VERSION,
			settings: { level: null, newPerDay: { cards: 0, points: 0 } },
			records: [],
			reviewLog: [],
			...overrides
		}
	};
}

/** A card record reviewed on day `reviewed` and last changed at `updatedAt`. */
function record(
	reviewed: number | null,
	updatedAt: number,
	{ suspended = false, reps = 1 } = {}
): ProgressRecord {
	return cardRecord('essen', {
		suspended,
		updatedAt,
		schedule: {
			cardId: 'c',
			stability: 1,
			difficulty: 5,
			state: 2,
			scheduleStatus: 'review',
			dueAt: '2026-03-01T00:00:00.000Z',
			lastReviewAt: reviewed === null ? null : `2026-01-0${reviewed}T00:00:00.000Z`,
			reps,
			lapses: 0,
			scheduledDays: 1,
			learningStep: 0
		}
	});
}

const written = (local: ProgressRecord, remote: ProgressRecord) =>
	changesFrom(document({ records: [local] }), document({ records: [remote] })).records;

describe('merging records', () => {
	it('adds a record this device lacks, and keeps one the server lacks', () => {
		const theirs = record(1, 1);

		expect(changesFrom(document(), document({ records: [theirs] })).records).toEqual([theirs]);
		expect(changesFrom(document({ records: [theirs] }), document()).records).toEqual([]);
	});

	it('writes nothing for equal records', () => {
		expect(written(record(1, 1), record(1, 1))).toEqual([]);
	});

	it('takes the schedule with the later review', () => {
		expect(written(record(1, 1), record(2, 2, { reps: 2 }))).toEqual([record(2, 2, { reps: 2 })]);
		expect(written(record(2, 2, { reps: 2 }), record(1, 1))).toEqual([]);
	});

	it('takes the server schedule when the reviews are at the same time', () => {
		expect(written(record(1, 1, { reps: 1 }), record(1, 1, { reps: 2 }))).toEqual([
			record(1, 1, { reps: 2 })
		]);
	});

	it.each([
		['never reviewed', record(null, 1).schedule],
		['unreadable', { junk: true }]
	])('takes a reviewed schedule over one that is %s', (_name, schedule) => {
		const none = cardRecord('essen', { schedule, updatedAt: 1 });

		expect(written(none, record(1, 1))).toEqual([record(1, 1)]);
		expect(written(record(1, 1), none)).toEqual([]);
	});

	it('takes the suspended state and time of the later change', () => {
		const mine = record(1, 1);
		const theirs = record(1, 3, { suspended: true });

		expect(written(mine, theirs)).toEqual([theirs]);
		expect(written(theirs, mine)).toEqual([]);
	});

	it('takes the server suspended state when the changes are at the same time', () => {
		expect(written(record(1, 1), record(1, 1, { suspended: true }))).toEqual([
			record(1, 1, { suspended: true })
		]);
	});

	it('keeps a newer schedule under a later suspension with an older one', () => {
		const reviewed = record(2, 2, { reps: 2 });
		const suspendedLater = record(1, 3, { suspended: true });
		const merged = record(2, 3, { reps: 2, suspended: true });

		expect(written(reviewed, suspendedLater)).toEqual([merged]);
		expect(written(suspendedLater, reviewed)).toEqual([merged]);
	});
});

describe('merging the review log', () => {
	const entry = (at: number, grade: 'good' | 'again' = 'good') => ({
		key: 'card:essen:de-en',
		at,
		grade
	});
	const added = (mine: ReturnType<typeof entry>[], theirs: ReturnType<typeof entry>[]) =>
		changesFrom(document({ reviewLog: mine }), document({ reviewLog: theirs })).reviewLog;

	it('adds the entries this device lacks', () => {
		expect(added([entry(1)], [entry(1), entry(2), entry(1, 'again')])).toEqual([
			entry(2),
			entry(1, 'again')
		]);
		expect(added([entry(1), entry(2)], [entry(1)])).toEqual([]);
	});

	it('keeps the larger number of copies of a repeated entry', () => {
		expect(added([entry(1)], [entry(1), entry(1), entry(1)])).toEqual([entry(1), entry(1)]);
		expect(added([entry(1), entry(1)], [entry(1)])).toEqual([]);
	});
});

describe('merging settings', () => {
	type Setting = 'level' | 'cards' | 'points';
	const values = { level: ['A1', 'B1'], cards: [5, 20], points: [3, 10] } as const;

	/** A document with this one setting, changed at `at`; null is nothing stored. */
	function withSetting(setting: Setting, value: unknown, at: number | null): SyncDocument {
		const base = document();
		base.changedAt[setting] = at;
		if (at !== null) {
			const { settings } = base.progress;
			if (setting === 'level') settings.level = value as 'A1';
			else settings.newPerDay[setting] = value as number;
		}
		return base;
	}

	describe.each(['level', 'cards', 'points'] as const)('%s', (setting) => {
		const [first, second] = values[setting];
		const change = (mine: number | null, theirs: number | null) =>
			changesFrom(withSetting(setting, first, mine), withSetting(setting, second, theirs)).settings[
				setting
			];

		it('takes the server value when it is later, or at the same time', () => {
			expect(change(1, 2)).toEqual({ value: second, changedAt: 2 });
			expect(change(2, 2)).toEqual({ value: second, changedAt: 2 });
		});

		it('keeps a later value of its own', () => {
			expect(change(3, 2)).toBeUndefined();
		});

		it('takes any stored value over none, even one with no known time', () => {
			expect(change(null, 0)).toEqual({ value: second, changedAt: 0 });
			expect(change(0, null)).toBeUndefined();
		});

		it('changes nothing when neither side has one', () => {
			expect(change(null, null)).toBeUndefined();
		});

		it('changes nothing when both sides already agree', () => {
			const same = withSetting(setting, first, 2);
			expect(changesFrom(same, structuredClone(same)).settings[setting]).toBeUndefined();
		});
	});
});
