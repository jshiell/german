import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const eslint = new ESLint();

/** The restriction rules that report on `code`, linted as if it were the file at `filePath`. */
async function restrictions(filePath: string, code: string): Promise<string[]> {
	const [result] = await eslint.lintText(code, { filePath });
	const messages = result?.messages ?? [];
	// A parse error or an ignored path would otherwise look like code that is allowed.
	expect(messages.filter((message) => message.ruleId === null)).toEqual([]);
	return messages.flatMap(({ ruleId }) => (ruleId?.startsWith('no-restricted-') ? [ruleId] : []));
}

const importing = (from: string) => `import value from '${from}';\nvalue();\n`;

// The first lint loads the config.
describe('lint rules', { timeout: 30_000 }, () => {
	describe('the content loader', () => {
		it.each([
			['app code', 'src/lib/x.ts', importing('#lib/content/load.ts')],
			['a re-export', 'src/lib/content/x.ts', "export * from './load.ts';\n"],
			[
				'the plugin, from a page',
				'src/routes/x.svelte',
				`<script lang="ts">\n${importing('#lib/content/vite-plugin.ts')}</script>\n`
			],
			['the clock', 'src/lib/time/clock.ts', importing('#lib/content/load.ts')]
		])('is blocked: %s', async (_name, filePath, code) => {
			expect(await restrictions(filePath, code)).toEqual(['no-restricted-imports']);
		});

		it.each([
			['src/lib/content/vite-plugin.ts', '#lib/content/load.ts'],
			['src/lib/x.test.ts', '#lib/content/load.ts'],
			['src/lib/x.contract.ts', '#lib/content/load.ts'],
			['scripts/x.ts', '#lib/content/load.ts'],
			['src/lib/x.ts', 'virtual:content'],
			['src/lib/x.ts', '#lib/content/schema.ts']
		])('allows %s to import %s', async (filePath, from) => {
			expect(await restrictions(filePath, importing(from))).toEqual([]);
		});
	});

	describe('the wall clock', () => {
		it.each([
			['Date.now()', 'src/lib/x.ts', 'export const at = Date.now();\n', 'properties'],
			['new Date()', 'src/lib/x.ts', 'export const at = new Date();\n', 'syntax'],
			['Date()', 'src/lib/x.ts', 'export const at = Date();\n', 'syntax'],
			['a template', 'src/routes/x.svelte', '<p>{Date.now()}</p>\n', 'properties'],
			[
				'the content plugin',
				'src/lib/content/vite-plugin.ts',
				'export const at = Date.now();\n',
				'properties'
			]
		])('is blocked: %s', async (_name, filePath, code, rule) => {
			expect(await restrictions(filePath, code)).toEqual([`no-restricted-${rule}`]);
		});

		it.each([
			['src/lib/x.ts', 'export const at = new Date(1);\n'],
			['src/lib/time/clock.ts', 'export const at = Date.now();\n'],
			['src/lib/x.test.ts', 'export const at = new Date();\n'],
			['src/lib/x.contract.ts', 'export const at = new Date();\n']
		])('allows %s to hold %s', async (filePath, code) => {
			expect(await restrictions(filePath, code)).toEqual([]);
		});
	});
});
