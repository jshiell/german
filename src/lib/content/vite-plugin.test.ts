import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadContentDir } from '#lib/content/load.ts';
import type { Content, ContentError } from '#lib/content/schema.ts';
import { contentFor, createContentPlugin } from '#lib/content/vite-plugin.ts';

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
		expect(built.grammar).toHaveLength(2);
	});
});

describe('createContentPlugin', () => {
	it('serves the content of the directory it is given', () => {
		const dir = path.join(import.meta.dirname, 'fixtures', 'good');
		const plugin = createContentPlugin({ dir });
		const load = plugin.load as (this: unknown, id: string) => string;

		const source = load.call({ addWatchFile: () => {} }, '\0virtual:content');

		expect(source).toContain('"topic":"food"');
	});
});

describe('createContentPlugin watching', () => {
	it('watches content files, never a directory, which Vite would try to resolve as an import', () => {
		const dir = path.join(import.meta.dirname, 'fixtures', 'good');
		const plugin = createContentPlugin({ dir });
		const load = plugin.load as (this: unknown, id: string) => string;
		const watched: string[] = [];

		load.call({ addWatchFile: (file: string) => watched.push(file) }, '\0virtual:content');

		expect(watched.length).toBeGreaterThan(0);
		expect(watched.every((file) => fs.statSync(file).isFile())).toBe(true);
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
