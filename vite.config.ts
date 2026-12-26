import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';
import { createContentPlugin } from './src/lib/content/vite-plugin.ts';

export default defineConfig({
	plugins: [
		sveltekit({ adapter: adapter({ fallback: '200.html' }) }),
		createContentPlugin({ dir: process.env.CONTENT_DIR ?? 'content' })
	],
	test: {
		include: ['src/**/*.test.ts', 'deploy/**/*.test.ts'],
		environment: 'node'
	}
});
