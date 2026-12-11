import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadContentDir } from '#lib/content/load.ts';

const seedDir = path.join(import.meta.dirname, '..', '..', '..', 'content');

describe('seed content', () => {
	const { errors, content } = loadContentDir(seedDir);

	it('validates', () => {
		expect(errors).toEqual([]);
	});

	it('has an A1 deck with a word and an A1 grammar point', () => {
		expect(content.decks.some((d) => d.level === 'A1' && d.words.length > 0)).toBe(true);
		expect(content.grammar.some((p) => p.level === 'A1' && p.items.length > 0)).toBe(true);
	});
});
