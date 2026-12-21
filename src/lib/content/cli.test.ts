import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = path.join(import.meta.dirname, '..', '..', '..');
const fixtures = path.join(import.meta.dirname, 'fixtures');
const good = path.join(fixtures, 'good');
const unlisted = path.join(fixtures, 'lint');
const bad = path.join(fixtures, 'bad');

function run(script: string, ...args: string[]) {
	const result = spawnSync(process.execPath, [path.join(root, 'scripts', script), ...args], {
		cwd: root,
		encoding: 'utf8'
	});
	return { status: result.status, out: result.stdout + result.stderr };
}

describe('content-report', () => {
	it('prints a line for every level', () => {
		const { status, out } = run('content-report.ts', 'content');

		expect(status).toBe(0);
		for (const level of ['A1', 'A2', 'B1', 'B2'])
			expect(out).toMatch(new RegExp(`^${level}\\b`, 'm'));
	});

	it('exits 1 when the content does not validate', () => {
		const { status, out } = run('content-report.ts', bad);

		expect(status).toBe(1);
		expect(out).toContain('words.0.article');
	});
});

describe('validate-content', () => {
	it('exits 0 for good content', () => {
		expect(run('validate-content.ts', good).status).toBe(0);
	});

	it('exits 1 and names the file for bad content', () => {
		const { status, out } = run('validate-content.ts', bad);

		expect(status).toBe(1);
		expect(out).toContain('a1/words/food.json');
		expect(out).toContain('words.0.article');
	});

	it('lints the content, naming the file and the order list', () => {
		const { status, out } = run('validate-content.ts', unlisted);

		expect(status).toBe(1);
		expect(out).toContain('a1/words/food.json');
		expect(out).toContain('order.A1.decks');
	});

	it('checks every directory it is given', () => {
		const { status, out } = run('validate-content.ts', good, bad);

		expect(status).toBe(1);
		expect(out).toContain('a1/words/food.json');
	});
});
