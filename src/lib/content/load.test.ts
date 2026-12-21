import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { loadContentDir } from '#lib/content/load.ts';
import { contentFor } from '#lib/content/vite-plugin.ts';

const lintDir = path.join(import.meta.dirname, 'fixtures', 'lint');
const goodDir = path.join(import.meta.dirname, 'fixtures', 'good');
const tempDirs: string[] = [];

function tempDir(files: Record<string, string>): string {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'content-'));
	tempDirs.push(dir);
	for (const [name, text] of Object.entries(files)) {
		const file = path.join(dir, name);
		fs.mkdirSync(path.dirname(file), { recursive: true });
		fs.writeFileSync(file, text);
	}
	return dir;
}

afterEach(() => {
	for (const dir of tempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe('loadContentDir', () => {
	it('loads a good content directory', () => {
		const { errors, content } = loadContentDir(goodDir);

		expect(errors).toEqual([]);
		expect(content.decks).toHaveLength(1);
	});

	it('names a file with malformed JSON', () => {
		const dir = tempDir({ 'levels.json': '{ "released": [] }', 'a1/words/food.json': '{ oops' });

		const { errors } = loadContentDir(dir);

		expect(errors).toHaveLength(1);
		expect(errors[0]).toMatchObject({ file: 'a1/words/food.json', path: '' });
	});

	it('reports a missing directory once', () => {
		const { errors } = loadContentDir(path.join(os.tmpdir(), 'no-such-content-dir'));

		expect(errors).toHaveLength(1);
		expect(errors[0]?.message).toContain('not found');
	});

	it('requires levels.json', () => {
		const { errors } = loadContentDir(tempDir({ 'readme.txt': 'hi' }));

		expect(errors).toHaveLength(1);
		expect(errors[0]).toMatchObject({ file: 'levels.json' });
	});

	it('ignores files that are not JSON', () => {
		const dir = tempDir({ 'levels.json': '{ "released": [] }', 'a1/notes.md': '# notes' });

		expect(loadContentDir(dir).errors).toEqual([]);
	});
});

describe('content order in a build', () => {
	function deck(topic: string, reviewed: boolean): string {
		const word = {
			id: `${topic}-word`,
			lemma: 'Brot',
			pos: 'noun',
			article: 'das',
			gloss: topic,
			example: { de: 'Ich esse Brot.', en: 'I eat bread.' },
			reviewed
		};
		return JSON.stringify({ level: 'A1', topic, words: [word] });
	}

	it('keeps the listed order of the reviewed decks', () => {
		const dir = tempDir({
			'a1/words/family.json': deck('family', true),
			'a1/words/food.json': deck('food', true),
			'a1/words/numbers.json': deck('numbers', false),
			'levels.json': JSON.stringify({
				released: [],
				order: { A1: { decks: ['numbers', 'food', 'family'] } }
			})
		});

		const loaded = loadContentDir(dir);
		const built = contentFor('build', loaded);

		expect(loaded.errors).toEqual([]);
		expect(built.decks.map((d) => d.topic)).toEqual(['food', 'family']);
	});

	it('reports lint errors only when asked', () => {
		expect(loadContentDir(lintDir).errors).toEqual([]);
		expect(loadContentDir(lintDir, { lint: true }).errors).toEqual([
			{
				file: 'a1/words/food.json',
				path: 'order.A1.decks',
				message: 'deck "food" is not listed in the order'
			}
		]);
	});
});
