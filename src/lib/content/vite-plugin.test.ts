import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadContentDir } from '#lib/content/load.ts';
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

describe('e2e content tree', () => {
	const dir = path.join(import.meta.dirname, '..', '..', '..', 'e2e', 'content');

	it('validates and survives a build, because all of it is reviewed', () => {
		const loaded = loadContentDir(dir);
		const built = contentFor('build', loaded);

		expect(loaded.errors).toEqual([]);
		expect(built.decks).toHaveLength(1);
		expect(built.grammar).toHaveLength(1);
	});
});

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
