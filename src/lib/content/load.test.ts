import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { loadContentDir } from '#lib/content/load.ts';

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
