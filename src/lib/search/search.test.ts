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
