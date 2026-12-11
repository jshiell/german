import { describe, expect, it } from 'vitest';
import type { Deck, Word } from '#lib/content/schema.ts';
import { cardsForDeck } from '#lib/flashcards/cards.ts';

const word = (overrides: Partial<Word>): Word => ({
	id: 'x',
	lemma: 'x',
	pos: 'noun',
	gloss: 'x',
	example: { de: 'x', en: 'x' },
	reviewed: true,
	...overrides
});

const deck: Deck = {
	level: 'A1',
	topic: 'food',
	words: [
		word({ id: 'brot', lemma: 'Brot', article: 'das', gloss: 'bread' }),
		word({ id: 'trinken', lemma: 'trinken', pos: 'verb', gloss: 'to drink' })
	]
};

describe('cardsForDeck', () => {
	const cards = cardsForDeck(deck);

	it('lists every de-en card in deck order, then every en-de card', () => {
		expect(cards.map((card) => card.key)).toEqual([
			'card:brot:de-en',
			'card:trinken:de-en',
			'card:brot:en-de',
			'card:trinken:en-de'
		]);
	});

	it('shows the article on German sides of nouns only', () => {
		const sides = cards.map(({ front, back }) => [front, back]);
		expect(sides).toEqual([
			['das Brot', 'bread'],
			['trinken', 'to drink'],
			['bread', 'das Brot'],
			['to drink', 'trinken']
		]);
	});

	it('keeps the word for marking', () => {
		expect(cards[0]!.word.id).toBe('brot');
		expect(cards[0]!.direction).toBe('de-en');
	});
});
