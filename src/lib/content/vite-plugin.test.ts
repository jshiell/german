import { describe, expect, it } from 'vitest';
import type { Content, ContentError } from '#lib/content/schema.ts';
import { contentFor } from '#lib/content/vite-plugin.ts';

const content: Content = {
	decks: [
		{
			level: 'A1',
			topic: 'food',
			words: [
				{
					id: 'essen',
					lemma: 'essen',
					pos: 'verb',
					gloss: 'to eat',
					example: { de: 'x', en: 'x' },
					reviewed: false
				}
			]
		}
	],
	grammar: [],
	released: []
};

describe('contentFor', () => {
	it('drops unreviewed content for a build', () => {
		expect(contentFor('build', { errors: [], content }).decks).toEqual([]);
	});

	it('keeps unreviewed content when serving', () => {
		expect(contentFor('serve', { errors: [], content })).toEqual(content);
	});

	it.each(['build', 'serve'] as const)('throws the error list on %s', (command) => {
		const errors: ContentError[] = [
			{ file: 'a1/words/food.json', path: 'words.0', message: 'bad' }
		];

		expect(() => contentFor(command, { errors, content })).toThrow(/a1\/words\/food\.json/);
	});
});
