import { describe, expect, it } from 'vitest';
import type { Deck, Word } from '#lib/content/schema.ts';
import { cardDetails, cardsForDeck, spokenWord } from '#lib/flashcards/cards.ts';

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

describe('cardsForDeck with verb forms', () => {
	const gehen = word({
		id: 'gehen',
		lemma: 'gehen',
		pos: 'verb',
		gloss: 'to go',
		forms: {
			present: ['geht'],
			past: ['ging', 'gieng'],
			perfect: ['ist gegangen'],
			reviewed: true
		}
	});
	const cards = cardsForDeck({ ...deck, words: [gehen, ...deck.words] });

	it('adds a forms card after all the meaning cards, for a verb with forms only', () => {
		expect(cards.map((card) => card.key)).toEqual([
			'card:gehen:de-en',
			'card:brot:de-en',
			'card:trinken:de-en',
			'card:gehen:en-de',
			'card:brot:en-de',
			'card:trinken:en-de',
			'card:gehen:forms'
		]);
	});

	it('asks for the lemma and answers with the first spelling of each form', () => {
		expect(cards.at(-1)).toMatchObject({
			direction: 'forms',
			front: 'gehen',
			back: 'geht · ging · ist gegangen'
		});
	});
});

describe('cardDetails', () => {
	const example = { de: 'Ich esse Apfel.', en: 'I eat an apple.' };

	it('writes the plural of a noun with the plural article', () => {
		const details = cardDetails(word({ article: 'der', lemma: 'Apfel', plural: 'Äpfel', example }));
		expect(details).toEqual({ example, pluralForm: 'die Äpfel' });
	});

	it('leaves the plural out for a noun without one', () => {
		expect(cardDetails(word({ article: 'die', lemma: 'Milch', example }))).toEqual({ example });
	});

	it('leaves the plural out for a word that is not a noun', () => {
		const details = cardDetails(word({ pos: 'verb', plural: 'x', example }));
		expect(details).toEqual({ example });
	});
});

describe('spokenWord', () => {
	it('says a noun with its article', () => {
		expect(spokenWord(word({ article: 'das', lemma: 'Brot' }))).toBe('das Brot');
	});

	it('reads a gap between two parts as a pause', () => {
		expect(spokenWord(word({ pos: 'phrase', lemma: 'entweder ... oder' }))).toBe('entweder, oder');
	});
});
