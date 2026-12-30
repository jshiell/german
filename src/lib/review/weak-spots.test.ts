import 'fake-indexeddb/auto';
import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import type { Content, Deck, GrammarPoint, Word } from '#lib/content/schema.ts';
import { openProgressStore } from '#lib/progress/idb-store.ts';
import type { ProgressRecord, ReviewLogEntry } from '#lib/progress/schema.ts';
import { cardRecord } from '#lib/progress/store.contract.ts';
import { practiceOrder, practiceReps, practiceReview, weakSpots } from '#lib/review/weak-spots.ts';
import type { GradeName } from '#lib/scheduling/scheduler.ts';
import { currentItem } from '#lib/study/session.ts';
import { createStudySession } from '#lib/study/study-session.svelte.ts';
import { fixedClock } from '#lib/time/clock.ts';

const now = Date.parse('2026-06-15T12:00:00Z');
const timeZone = 'UTC';

const word = (id: string): Word => ({
	id,
	lemma: id,
	pos: 'other',
	gloss: id,
	example: { de: 'x', en: 'x' },
	reviewed: true
});

const deck = (level: Deck['level'], id: string): Deck => ({ level, topic: id, words: [word(id)] });

const point = (id: string): GrammarPoint => ({
	id,
	level: 'A2',
	title: id,
	explanation: 'x',
	reviewed: true,
	items: [
		{
			id: `${id}-1`,
			type: 'typed',
			sentence: 'Ich ___ müde.',
			translation: 'I am tired.',
			accepted: ['bin'],
			reviewed: true
		}
	]
});

const content: Content = {
	decks: [deck('A1', 'brot'), deck('B2', 'zuerst')],
	grammar: [point('sein')],
	released: []
};

const miss = (key: string, at: string, grade: ReviewLogEntry['grade'] = 'again') => ({
	key,
	at: Date.parse(at),
	grade
});

const spots = (log: ReviewLogEntry[], records: ProgressRecord[] = []) =>
	weakSpots({ content, records, log, now, timeZone });
const keys = (log: ReviewLogEntry[], records?: ProgressRecord[]) =>
	spots(log, records).map(({ key }) => key);

describe('weakSpots', () => {
	it('lists what was graded Again twice, not once', () => {
		const log = [
			miss('card:brot:de-en', '2026-06-14T12:00:00Z'),
			miss('card:brot:de-en', '2026-06-15T09:00:00Z'),
			miss('point:sein', '2026-06-15T09:00:00Z')
		];

		expect(spots(log)).toEqual([
			expect.objectContaining({ key: 'card:brot:de-en', kind: 'card', misses: 2 })
		]);
	});

	it('counts today and the 29 days before it', () => {
		const log = [
			miss('card:brot:de-en', '2026-05-17T00:00:00Z'),
			miss('card:brot:de-en', '2026-06-15T09:00:00Z'),
			miss('point:sein', '2026-05-16T23:59:00Z'),
			miss('point:sein', '2026-06-15T09:00:00Z')
		];

		expect(keys(log)).toEqual(['card:brot:de-en']);
	});

	it('ignores a miss dated after today', () => {
		const log = [
			miss('card:brot:de-en', '2026-06-15T09:00:00Z'),
			miss('card:brot:de-en', '2026-06-16T00:00:00Z')
		];

		expect(keys(log)).toEqual([]);
	});

	it('does not count Good, Hard or Easy', () => {
		const at = '2026-06-15T09:00:00Z';
		const log = [
			miss('card:brot:de-en', at),
			miss('card:brot:de-en', at, 'hard'),
			miss('card:brot:de-en', at, 'good'),
			miss('card:brot:de-en', at, 'easy')
		];

		expect(keys(log)).toEqual([]);
	});

	it('leaves out suspended cards and keys that are not in the content', () => {
		const suspended: ProgressRecord = {
			key: 'card:brot:de-en',
			kind: 'card',
			itemId: 'brot',
			direction: 'de-en',
			suspended: true,
			schedule: {},
			updatedAt: now
		};
		const log = ['card:brot:de-en', 'card:gone:de-en', 'gender:brot'].flatMap((key) => [
			miss(key, '2026-06-15T09:00:00Z'),
			miss(key, '2026-06-15T10:00:00Z')
		]);

		expect(keys(log, [suspended])).toEqual([]);
	});

	it('orders by misses, then the latest miss, then content order', () => {
		const log = [
			// The most misses, though the oldest.
			...[1, 2, 3].map(() => miss('point:sein', '2026-06-01T12:00:00Z')),
			miss('card:brot:de-en', '2026-06-10T12:00:00Z'),
			miss('card:brot:de-en', '2026-06-10T12:00:00Z'),
			miss('card:zuerst:en-de', '2026-06-12T12:00:00Z'),
			miss('card:zuerst:en-de', '2026-06-02T12:00:00Z'),
			miss('card:zuerst:de-en', '2026-06-10T12:00:00Z'),
			miss('card:zuerst:de-en', '2026-06-10T12:00:00Z')
		];

		expect(keys(log)).toEqual([
			'point:sein',
			'card:zuerst:en-de',
			'card:brot:de-en',
			'card:zuerst:de-en'
		]);
	});
});

describe('practiceReview', () => {
	async function practice() {
		const store = await openProgressStore({ name: `weak-${randomUUID()}` });
		await store.saveReview({
			record: cardRecord('brot'),
			entry: miss('card:brot:de-en', '2026-06-15T09:00:00Z')
		});
		const study = createStudySession<{ key: string }, { dueAt: number; reps: number }>({
			queueFor: () => [{ key: 'a' }, { key: 'b' }],
			review: async ({ grade, now }) => practiceReview({ grade, now, reps: 2 }),
			openStore: async () => store,
			clock: fixedClock(now)
		});
		await study.start();
		const queued = () => study.session?.queue.map(({ key }) => key);
		const current = () => study.session && currentItem(study.session)?.key;
		return { store, study, queued, current };
	}

	it('sends an item graded Again to the back', async () => {
		const { study, queued, current } = await practice();

		await study.grade('again');
		study.advance();

		expect(current()).toBe('b');
		expect(queued()).toEqual(['b', 'a']);
	});

	it.each<GradeName>(['hard', 'good', 'easy'])('drops an item graded %s', async (grade) => {
		const { study, queued } = await practice();

		await study.grade(grade);
		study.advance();

		expect(queued()).toEqual(['b']);
	});

	it('counts the sentence on and saves nothing', async () => {
		const { store, study } = await practice();
		const records = await store.listRecords();
		const log = await store.listReviewLog();

		const saved = await study.grade('good');

		expect(saved?.reps).toBe(3);
		expect(await store.listRecords()).toEqual(records);
		expect(await store.listReviewLog()).toEqual(log);
	});
});

describe('practiceReps', () => {
	it("leaves each key's count when the draw is 0", () => {
		expect(practiceReps({ a: 2 }, ['a', 'b'], () => 0)).toEqual({ a: 2, b: 0 });
	});

	it('moves each key on by its own draw', () => {
		const draws = [0.0000015, 0.0000025];

		expect(practiceReps({ a: 2 }, ['a', 'b'], () => draws.shift()!)).toEqual({ a: 3, b: 2 });
	});
});

describe('practiceOrder', () => {
	it('sorts by a draw for each item', () => {
		const draws = [0.9, 0.1, 0.5];

		expect(practiceOrder(['a', 'b', 'c'], () => draws.shift()!)).toEqual(['b', 'c', 'a']);
	});

	it('keeps the given order when every draw is the same', () => {
		expect(practiceOrder(['a', 'b', 'c'], () => 0)).toEqual(['a', 'b', 'c']);
	});
});
