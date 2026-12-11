import { describe, expect, it } from 'vitest';
import type { FlashCard } from '#lib/flashcards/cards.ts';
import {
	SESSION_REPEAT_WINDOW_MS,
	answer,
	currentCard,
	startSession
} from '#lib/flashcards/session.ts';

const now = 1_000_000;
const MINUTE = 60_000;

const card = (id: string) => ({ key: `card:${id}:de-en` }) as FlashCard;
const keys = (session: ReturnType<typeof startSession>) => {
	const out: string[] = [];
	let rest = session;
	while (currentCard(rest)) {
		out.push(currentCard(rest)!.key);
		rest = answer(rest, 'easy', now + 8 * 24 * 60 * MINUTE, now);
	}
	return out;
};

describe('session', () => {
	const start = () => startSession([card('a'), card('b'), card('c')]);

	it('starts at the first card', () => {
		expect(currentCard(start())?.key).toBe('card:a:de-en');
	});

	it('re-appends a card due within the repeat window', () => {
		const next = answer(start(), 'good', now + 10 * MINUTE, now);
		expect(keys(next)).toEqual(['card:b:de-en', 'card:c:de-en', 'card:a:de-en']);
	});

	it('re-appends a card due exactly at the window edge', () => {
		const next = answer(start(), 'again', now + SESSION_REPEAT_WINDOW_MS, now);
		expect(keys(next)).toEqual(['card:b:de-en', 'card:c:de-en', 'card:a:de-en']);
	});

	it('drops a card due beyond the window', () => {
		const next = answer(start(), 'easy', now + SESSION_REPEAT_WINDOW_MS + 1, now);
		expect(keys(next)).toEqual(['card:b:de-en', 'card:c:de-en']);
	});

	it('ends with no current card', () => {
		const session = startSession([card('a')]);
		expect(currentCard(answer(session, 'easy', now + 8 * 24 * 60 * MINUTE, now))).toBeUndefined();
	});
});
