import js from '@eslint/js';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';
import ts from 'typescript-eslint';

export default ts.config(
	{
		ignores: ['build/', '.svelte-kit/', 'node_modules/', 'test-results/', 'playwright-report/']
	},
	js.configs.recommended,
	...ts.configs.recommended,
	...svelte.configs.recommended,
	{
		languageOptions: { globals: { ...globals.browser, ...globals.node } }
	},
	{
		files: ['**/*.svelte', '**/*.svelte.ts'],
		languageOptions: { parserOptions: { parser: ts.parser } }
	},
	{
		// App code. The plugin runs at build time and is how the content gets in.
		files: ['src/**'],
		ignores: ['**/*.test.ts', '**/*.contract.ts', 'src/lib/content/vite-plugin.ts'],
		rules: {
			'no-restricted-imports': [
				'error',
				{
					patterns: [
						{
							regex: '(^|/)(load|vite-plugin)(\\.ts)?$',
							message: 'App code reads content through virtual:content.'
						}
					]
				}
			]
		}
	}
);
