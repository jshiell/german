import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
	agentsNames,
	agentsPaths,
	unresolvedNames,
	unresolvedPaths,
	unreferencedDocs,
	UNCHECKED_NAMES
} from '#lib/agents-doc.ts';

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

const EXCLUDED_SOURCES = ['src/lib/agents-doc.test.ts', 'AGENTS.md'];

function isSourceFile(file: string): boolean {
	if (EXCLUDED_SOURCES.includes(file)) return false;
	if (/^(src|e2e|scripts|deploy\/sync)\//.test(file)) return true;
	return !file.includes('/') && !file.endsWith('.md') && !file.includes('lock');
}

describe('agentsNames', () => {
	it('extracts identifiers', () => {
		const text = [
			'Names: `fooBar`, `FOO_BAR`, `makeFoo()`, `foo.start()`, `fooBar(a, b)`, `FooBar`.',
			'Not names: `status`, `STRASSE`, `Session<T>`, `Foo.svelte`, `await expect(target).toBeFocused()`,',
			'`new Date()`, `.last()`, `mark(answer, accepted)`, `src/foo.ts`.'
		].join('\n');

		expect(agentsNames(text)).toEqual([
			{ kind: 'identifier', name: 'fooBar' },
			{ kind: 'identifier', name: 'FOO_BAR' },
			{ kind: 'identifier', name: 'makeFoo' },
			{ kind: 'identifier', name: 'foo.start' },
			{ kind: 'identifier', name: 'FooBar' }
		]);
	});

	it('extracts test ids written as data-testid', () => {
		const text =
			'Shows `<p data-testid="fooBaz">N left</p>` and `data-testid="qux-id"`, not `plain-id`.';

		expect(agentsNames(text)).toEqual([
			{ kind: 'testid', name: 'fooBaz' },
			{ kind: 'testid', name: 'qux-id' }
		]);
	});

	it('extracts classes and attributes from selectors', () => {
		const text = [
			'Hooks: `<p class="fooBox">`, `.muted` and `.levels [aria-current=\'true\']`.',
			'Not selectors: `.json`, `.last()`, `.ts`.'
		].join('\n');

		expect(agentsNames(text)).toEqual([
			{ kind: 'class', name: 'fooBox' },
			{ kind: 'class', name: 'muted' },
			{ kind: 'class', name: 'levels' },
			{ kind: 'attribute', name: 'aria-current' }
		]);
	});
});

describe('agent docs', () => {
	const root = join(import.meta.dirname, '..', '..');
	const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], {
		cwd: root,
		encoding: 'utf8'
	})
		.split('\n')
		.filter((file) => file && existsSync(join(root, file)));
	const read = (path: string) => readFileSync(join(root, path), 'utf8');
	const areaDocs = files.filter((file) => /^docs\/agents\/[^/]+\.md$/.test(file));
	const docs = ['AGENTS.md', ...areaDocs].map((path) => ({ path, text: read(path) }));

	it('names only files that exist', () => {
		const unresolved = docs.flatMap(({ path, text }) =>
			unresolvedPaths(agentsPaths(text), files).map((missing) => ({ path, missing }))
		);

		expect(unresolved).toEqual([]);
	});

	it('names only identifiers, test ids and selectors the source has', () => {
		const sources = files.filter(isSourceFile).map((path) => ({ path, text: read(path) }));
		const unresolved = docs.flatMap(({ path, text }) =>
			unresolvedNames(agentsNames(text), sources, UNCHECKED_NAMES).map((name) => ({
				path,
				...name
			}))
		);

		expect(unresolved).toEqual([]);
	});

	it('points to every area file from AGENTS.md', () => {
		expect(unreferencedDocs(read('AGENTS.md'), areaDocs)).toEqual([]);
	});
});

describe('unreferencedDocs', () => {
	it('returns the docs not named by their full path in backticks', () => {
		const text = 'Read `docs/agents/one.md`, `two.md` and [three](docs/agents/three.md).';
		const docs = ['docs/agents/one.md', 'docs/agents/two.md', 'docs/agents/three.md'];

		expect(unreferencedDocs(text, docs)).toEqual(['docs/agents/two.md', 'docs/agents/three.md']);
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

	it('takes a bare name that is a root file to mean that file', () => {
		const nested = ['tsconfig.json', 'src/service-worker/tsconfig.json'];
		expect(unresolvedPaths(['tsconfig.json'], nested)).toEqual([]);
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

describe('unresolvedNames', () => {
	const sources = [
		{ path: 'src/a.ts', text: 'const fooBar = 1; a.b(); fooBarX(); data-testid="seen-id"' },
		{ path: 'src/app.css', text: '.boxy { } .boxy-wide { } [data-state] { }' },
		{ path: 'src/b.svelte', text: '<p class="onlyHere">.inSvelte</p>' }
	];

	it('matches an identifier as a whole word', () => {
		const names = [
			{ kind: 'identifier' as const, name: 'fooBar' },
			{ kind: 'identifier' as const, name: 'fooBa' },
			{ kind: 'identifier' as const, name: 'a.b' },
			{ kind: 'identifier' as const, name: 'aXb' }
		];

		expect(unresolvedNames(names, sources, [])).toEqual([
			{ kind: 'identifier', name: 'fooBa' },
			{ kind: 'identifier', name: 'aXb' }
		]);
	});

	it('matches a test id only as data-testid', () => {
		const names = [
			{ kind: 'testid' as const, name: 'seen-id' },
			{ kind: 'testid' as const, name: 'fooBar' }
		];

		expect(unresolvedNames(names, sources, [])).toEqual([{ kind: 'testid', name: 'fooBar' }]);
	});

	it('matches a class in a css source, ending at a name boundary', () => {
		const names = [
			{ kind: 'class' as const, name: 'boxy' },
			{ kind: 'class' as const, name: 'boxy-wid' },
			{ kind: 'class' as const, name: 'onlyHere' },
			{ kind: 'class' as const, name: 'inSvelte' }
		];

		expect(unresolvedNames(names, sources, [])).toEqual([
			{ kind: 'class', name: 'boxy-wid' },
			{ kind: 'class', name: 'onlyHere' },
			{ kind: 'class', name: 'inSvelte' }
		]);
	});

	it('matches an attribute as a substring', () => {
		const names = [
			{ kind: 'attribute' as const, name: 'data-state' },
			{ kind: 'attribute' as const, name: 'data-gone' }
		];

		expect(unresolvedNames(names, sources, [])).toEqual([{ kind: 'attribute', name: 'data-gone' }]);
	});

	it('skips names on the allowlist', () => {
		const names = [
			{ kind: 'identifier' as const, name: 'missingOne' },
			{ kind: 'identifier' as const, name: 'missingTwo' }
		];

		expect(unresolvedNames(names, sources, ['missingOne'])).toEqual([
			{ kind: 'identifier', name: 'missingTwo' }
		]);
	});
});
