import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { agentsPaths, unresolvedPaths } from '#lib/agents-doc.ts';

describe('agentsPaths', () => {
	it('keeps file paths and resolves #lib/', () => {
		const text = [
			'See `study/session.ts`, `#lib/time/day.ts` and `vite.config.ts`.',
			'Not paths: `content/<level>/words/<topic>.json`, `src/**/*.test.ts`,',
			'`Pacific/Apia`, `/grammar/practice`, `~/.npm`, `$app/types`, `mark()`.'
		].join('\n');

		expect(agentsPaths(text)).toEqual([
			'study/session.ts',
			'src/lib/time/day.ts',
			'vite.config.ts'
		]);
	});
});

describe('AGENTS.md', () => {
	it('names only files that exist', () => {
		const root = join(import.meta.dirname, '..', '..');
		const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], {
			cwd: root,
			encoding: 'utf8'
		})
			.split('\n')
			.filter(Boolean);
		const text = readFileSync(join(root, 'AGENTS.md'), 'utf8');

		expect(unresolvedPaths(agentsPaths(text), files)).toEqual([]);
	});
});

describe('unresolvedPaths', () => {
	const files = [
		'vite.config.ts',
		'src/lib/study/session.ts',
		'src/lib/content/schema.ts',
		'src/lib/progress/schema.ts'
	];

	it('matches a path by suffix on a directory boundary', () => {
		expect(unresolvedPaths(['study/session.ts', 'src/lib/study/session.ts'], files)).toEqual([]);
		expect(unresolvedPaths(['ession.ts', 'tudy/session.ts'], files)).toEqual([
			'ession.ts',
			'tudy/session.ts'
		]);
	});

	it('accepts a bare name only when exactly one file has it', () => {
		expect(unresolvedPaths(['vite.config.ts', 'session.ts'], files)).toEqual([]);
		expect(unresolvedPaths(['schema.ts'], files)).toEqual(['schema.ts']);
	});

	it('returns a path no file has', () => {
		expect(unresolvedPaths(['flashcards/session.ts', 'missing.ts'], files)).toEqual([
			'flashcards/session.ts',
			'missing.ts'
		]);
	});
});
