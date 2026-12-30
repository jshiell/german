import { describe, expect, it } from 'vitest';
import {
	SESSION_REPEAT_WINDOW_MS,
	answer,
	currentItem,
	removeCurrent,
	replaceItems,
	startSession,
	summary
} from '#lib/study/session.ts';

const now = 1_000_000;
const MINUTE = 60_000;

const item = (id: string) => ({ key: `card:${id}:de-en` });
const keys = (session: ReturnType<typeof startSession>) => {
	const out: string[] = [];
	let rest = session;
	while (currentItem(rest)) {
		out.push(currentItem(rest)!.key);
		rest = answer(rest, 'easy', now + 8 * 24 * 60 * MINUTE, now);
	}
	return out;
};

describe('session', () => {
	const start = () => startSession([item('a'), item('b'), item('c')]);

	it('starts at the first item', () => {
		expect(currentItem(start())?.key).toBe('card:a:de-en');
	});

	it('re-appends an item due within the repeat window', () => {
		const next = answer(start(), 'good', now + 10 * MINUTE, now);
		expect(keys(next)).toEqual(['card:b:de-en', 'card:c:de-en', 'card:a:de-en']);
	});

	it('re-appends an item due exactly at the window edge', () => {
		const next = answer(start(), 'again', now + SESSION_REPEAT_WINDOW_MS, now);
		expect(keys(next)).toEqual(['card:b:de-en', 'card:c:de-en', 'card:a:de-en']);
	});

	it('drops an item due beyond the window', () => {
		const next = answer(start(), 'easy', now + SESSION_REPEAT_WINDOW_MS + 1, now);
		expect(keys(next)).toEqual(['card:b:de-en', 'card:c:de-en']);
	});

	it('summarises a mixed run', () => {
		const far = now + 8 * 24 * 60 * MINUTE;
		let session = startSession([item('a'), item('b')]);
		expect(summary(session)).toEqual({
			reviewed: 0,
			counts: { again: 0, hard: 0, good: 0, easy: 0 },
			done: false
		});
		session = answer(session, 'again', now + MINUTE, now);
		session = answer(session, 'easy', far, now);
		session = answer(session, 'good', far, now);
		expect(summary(session)).toEqual({
			reviewed: 3,
			counts: { again: 1, hard: 0, good: 1, easy: 1 },
			done: true
		});
	});

	it('ends with no current item', () => {
		const session = startSession([item('a')]);
		expect(currentItem(answer(session, 'easy', now + 8 * 24 * 60 * MINUTE, now))).toBeUndefined();
	});

	it('removes the current item without counting a grade', () => {
		const after = removeCurrent(start());

		expect(keys(after)).toEqual(['card:b:de-en', 'card:c:de-en']);
		expect(summary(after).reviewed).toBe(0);
	});
});

describe('dropped items', () => {
	const session = () => startSession([item('a'), item('b'), item('c')]);

	it('are reported after a removal, also once another item is graded', () => {
		const removed = removeCurrent(session());

		expect(summary(removed).dropped).toBe(true);
		expect(summary(answer(removed, 'good', now + MINUTE, now)).dropped).toBe(true);
	});

	it('are reported after a replacement that drops a key, and not after one that drops none', () => {
		expect(summary(replaceItems(session(), [item('a').key], [])).dropped).toBe(true);
		expect(summary(replaceItems(session(), [], [item('d')])).dropped).toBeUndefined();
	});
});

describe('replaceItems', () => {
	it('drops the keys, appends only what is neither queued nor dropped, and keeps the counts', () => {
		const graded = answer(
			startSession([item('a'), item('b'), item('c')]),
			'good',
			now + MINUTE,
			now
		);

		const next = replaceItems(
			graded,
			[item('b').key, item('x').key],
			[item('b'), item('x'), item('c'), item('d')]
		);

		expect(keys(next)).toEqual([item('c').key, item('a').key, item('d').key]);
		expect(next.counts).toEqual(graded.counts);
	});
});
