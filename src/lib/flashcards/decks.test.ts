import { describe, expect, it } from 'vitest';
import type { Content, Deck } from '#lib/content/schema.ts';
import { decksForLevel, deckSlug, deckTitle, findDeck } from '#lib/flashcards/decks.ts';

const deck = (level: Deck['level'], topic: string): Deck => ({ level, topic, words: [] });
const content: Content = {
	decks: [deck('A1', 'food'), deck('A1', 'at home'), deck('A2', 'travel')],
	grammar: [],
	released: []
};

describe('decks', () => {
	it('names a deck by lowercase level and topic', () => {
		expect(deckSlug(deck('A1', 'food'))).toBe('a1-food');
	});

	it('titles a deck by its title, or its topic when it has none', () => {
		expect(deckTitle({ ...deck('A1', 'public-transport'), title: 'Public transport' })).toBe(
			'Public transport'
		);
		expect(deckTitle(deck('A1', 'food'))).toBe('food');
	});

	it('finds a deck by slug, including a topic with a space', () => {
		expect(findDeck(content, 'a1-food')?.topic).toBe('food');
		expect(findDeck(content, 'a1-at home')?.topic).toBe('at home');
	});

	it('finds nothing for an unknown slug', () => {
		expect(findDeck(content, 'a1-nope')).toBeUndefined();
		expect(findDeck(content, 'zz-nope')).toBeUndefined();
	});

	it('lists the decks of a level', () => {
		expect(decksForLevel(content, 'A1').map((d) => d.topic)).toEqual(['food', 'at home']);
		expect(decksForLevel(content, 'B2')).toEqual([]);
	});
});
