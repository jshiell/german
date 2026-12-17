import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = path.join(import.meta.dirname, '..');
const GITIGNORED = ['build', 'node_modules', '.svelte-kit'];

function stripFences(markdown: string): string {
	return markdown.replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1[^\n]*$/gm, '');
}

function scriptsNamed(markdown: string): string[] {
	const names = [...markdown.matchAll(/npm run ([\w:-]+)/g)].map((m) =>
		(m[1] ?? '').replace(/:$/, '')
	);
	return [...new Set(names)];
}

function relativeLinks(markdown: string): string[] {
	const targets = [
		...stripFences(markdown).matchAll(/\]\((<[^>]*>|[^)\s]*)(?:\s+"[^"]*")?\)/g)
	].map((m) => (m[1] ?? '').replace(/^<|>$/g, ''));
	return targets
		.filter((t) => t !== '' && !/^([a-z][a-z0-9+.-]*:|#)/i.test(t))
		.map((t) => t.replace(/#.*$/, ''))
		.filter((t) => t !== '');
}

function h2Headings(markdown: string): string[] {
	return [...stripFences(markdown).matchAll(/^## (.+)$/gm)].map((m) => m[1] ?? '');
}

describe('scriptsNamed', () => {
	it('reads names with colons and hyphens', () => {
		expect(scriptsNamed('Run `npm run test:e2e` or npm run validate-content.')).toEqual([
			'test:e2e',
			'validate-content'
		]);
	});

	it('drops a trailing colon', () => {
		expect(scriptsNamed('npm run lint: checks style')).toEqual(['lint']);
	});

	it('finds commands inside fenced code', () => {
		expect(scriptsNamed('```sh\nnpm run dev\n```')).toEqual(['dev']);
	});

	it('ignores npm test and npx', () => {
		expect(scriptsNamed('npm test\nnpx sirv build')).toEqual([]);
	});
});

describe('relativeLinks', () => {
	it('keeps relative targets', () => {
		expect(relativeLinks('[a](docs/deploy.md) and [b](AGENTS.md)')).toEqual([
			'docs/deploy.md',
			'AGENTS.md'
		]);
	});

	it('skips URLs, mailto and anchor-only targets', () => {
		expect(relativeLinks('[a](https://x.org) [b](mailto:a@b.c) [c](#top)')).toEqual([]);
	});

	it('strips a fragment and a title', () => {
		expect(relativeLinks('[a](docs/deploy.md#hosting "Hosting")')).toEqual(['docs/deploy.md']);
	});

	it('accepts an angle-bracket target', () => {
		expect(relativeLinks('[a](<docs/deploy.md>)')).toEqual(['docs/deploy.md']);
	});

	it('ignores links inside fenced code', () => {
		expect(relativeLinks('```md\n[a](nope.md)\n```')).toEqual([]);
	});
});

describe('h2Headings', () => {
	it('reads level-two headings only', () => {
		expect(h2Headings('# T\n## A\n### B\n## C')).toEqual(['A', 'C']);
	});

	it('ignores a heading-like line in fenced code', () => {
		expect(h2Headings('## A\n```sh\n## comment\n```\n## B')).toEqual(['A', 'B']);
	});
});

describe('README.md', () => {
	const readme = () => fs.readFileSync(path.join(root, 'README.md'), 'utf8');
	const scripts = () =>
		Object.keys(JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).scripts);

	it('starts with a title', () => {
		expect(readme().startsWith('# ')).toBe(true);
	});

	it('names only npm scripts that exist', () => {
		for (const name of scriptsNamed(readme())) expect(scripts()).toContain(name);
	});

	it('links only to files that exist and are committed', () => {
		for (const target of relativeLinks(readme())) {
			expect(fs.existsSync(path.join(root, target)), target).toBe(true);
			expect(GITIGNORED).not.toContain(target.split('/')[0]);
		}
	});

	it('documents running and building the app', () => {
		expect(scriptsNamed(readme())).toEqual(expect.arrayContaining(['dev', 'build']));
		expect(relativeLinks(readme())).toContain('docs/deploy.md');
	});

	it('documents the verify gate and links the contributor rules', () => {
		expect(scriptsNamed(readme())).toContain('verify');
		expect(relativeLinks(readme())).toContain('AGENTS.md');
	});

	it('ends with the architecture section', () => {
		const headings = h2Headings(readme());
		expect(headings).toContain('Architecture');
		expect(headings.at(-1)).toBe('Architecture');
	});
});
