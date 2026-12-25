import { describe, expect, it } from 'vitest';
import type { Content, Deck, Word } from '#lib/content/schema.ts';
import { createSearch } from '#lib/search/search.ts';

const word = (lemma: string, overrides: Partial<Word> = {}): Word => ({
	id: lemma,
	lemma,
	pos: 'other',
	gloss: 'x',
	example: { de: 'x', en: 'x' },
	reviewed: true,
	...overrides
});

const deck = (words: Word[], level: Deck['level'] = 'A1', topic = 'food'): Deck => ({
	level,
	topic,
	words
});

const content = (overrides: Partial<Content>): Content => ({
	decks: [],
	grammar: [],
	released: [],
	...overrides
});

const lemmas = (query: string, ...words: Word[]) =>
	createSearch(content({ decks: [deck(words)] }))(query).words.items.map((hit) => hit.word.lemma);

describe('matching words', () => {
	const bread = word('Brot', { gloss: 'bread' });

	it('finds a word by part of its lemma or gloss, in any case', () => {
		expect(lemmas('BRO', bread)).toEqual(['Brot']);
		expect(lemmas('Read', bread)).toEqual(['Brot']);
		expect(lemmas('milk', bread)).toEqual([]);
	});

	it('says where each word was found, with the total', () => {
		const search = createSearch(content({ decks: [deck([bread], 'B1', 'shop')] }));

		expect(search('brot').words).toEqual({
			items: [{ word: bread, level: 'B1', topic: 'shop' }],
			total: 1
		});
	});
});

describe('umlauts and ß', () => {
	it('finds an umlaut typed without it or spelled out', () => {
		const tired = word('müde');

		expect(lemmas('mude', tired)).toEqual(['müde']);
		expect(lemmas('muede', tired)).toEqual(['müde']);
		expect(lemmas('MÜDE', tired)).toEqual(['müde']);
	});

	it('finds ß typed as ss, and the other way round', () => {
		expect(lemmas('strasse', word('Straße'))).toEqual(['Straße']);
		expect(lemmas('Kuß', word('Kuss'))).toEqual(['Kuss']);
	});
});

describe('the other spellings of a word', () => {
	const bread = word('Brot', {
		pos: 'noun',
		article: 'das',
		plural: 'Brote',
		alternatives: ['der Laib']
	});
	const drink = word('trinken', { pos: 'verb', gloss: 'to drink' });
	const go = word('gehen', {
		pos: 'verb',
		forms: {
			present: ['geht'],
			past: ['ging'],
			perfect: ['ist gegangen'],
			reviewed: true
		}
	});

	it.each([
		['das Brot', bread],
		['die Brote', bread],
		['der Brot', bread],
		['Laib', bread],
		['der Laib', bread],
		['to drink', drink],
		['the drink', drink],
		['geht', go],
		['ging', go],
		['gegangen', go],
		['ist gegangen', go]
	])('finds "%s"', (query, expected) => {
		expect(lemmas(query, bread, drink, go)).toContain(expected.lemma);
	});

	it('keeps a leading article that is all that was typed', () => {
		expect(lemmas('die', word('sterben', { gloss: 'to die' }))).toEqual(['sterben']);
	});

	it('splits a gloss into meanings, without its bracketed notes', () => {
		const than = word('als', { gloss: 'than / when (once, past)' });

		expect(lemmas('than', than)).toEqual(['als']);
		expect(lemmas('when', than)).toEqual(['als']);
		expect(lemmas('past', than)).toEqual([]);
		expect(lemmas('than / when', than)).toEqual([]);
	});
});
