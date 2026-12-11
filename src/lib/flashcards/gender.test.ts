import { describe, expect, it } from 'vitest';
import type { Deck, Word } from '#lib/content/schema.ts';
import { checkGender, genderPrompts } from '#lib/flashcards/gender.ts';

const word = (overrides: Partial<Word>): Word => ({
	id: 'x',
	lemma: 'x',
	pos: 'noun',
	gloss: 'x',
	example: { de: 'x', en: 'x' },
	reviewed: true,
	...overrides
});

const deck = (words: Word[]): Deck => ({ level: 'A1', topic: 'food', words });

describe('genderPrompts', () => {
	it('gives one prompt per noun, in deck order', () => {
		const prompts = genderPrompts(
			deck([
				word({ id: 'brot', lemma: 'Brot', article: 'das' }),
				word({ id: 'trinken', lemma: 'trinken', pos: 'verb' }),
				word({ id: 'milch', lemma: 'Milch', article: 'die' })
			])
		);
		expect(prompts.map((prompt) => [prompt.lemma, prompt.article])).toEqual([
			['Brot', 'das'],
			['Milch', 'die']
		]);
	});

	it('gives none for a deck without nouns', () => {
		expect(genderPrompts(deck([word({ pos: 'verb' })]))).toEqual([]);
	});
});

describe('checkGender', () => {
	const [prompt] = genderPrompts(deck([word({ id: 'brot', lemma: 'Brot', article: 'das' })]));

	it('accepts the right article', () => {
		expect(checkGender(prompt!, 'das')).toEqual({ outcome: 'correct', expected: 'das' });
	});

	it('reports the expected article for a wrong choice', () => {
		expect(checkGender(prompt!, 'der')).toEqual({ outcome: 'wrong', expected: 'das' });
	});
});
