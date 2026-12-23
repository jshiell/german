import { describe, expect, it } from 'vitest';
import { precacheUrls } from '#lib/offline/cache.ts';

const worker = 'https://example.test/service-worker.js';

describe('precacheUrls', () => {
	const files = (...paths: string[]) => paths.map((path) => ({ path }));
	const build = { immutable: files('_app/immutable/a.js'), assets: files('icons/icon.png') };

	it('lists the build files, the assets and the shell', () => {
		expect(precacheUrls(build, worker)).toEqual([
			'https://example.test/_app/immutable/a.js',
			'https://example.test/icons/icon.png',
			'https://example.test/200.html'
		]);
	});

	it('resolves against a base path', () => {
		expect(precacheUrls(build, 'https://example.test/german/service-worker.js')).toContain(
			'https://example.test/german/icons/icon.png'
		);
	});

	it('lists a file once', () => {
		const twice = { immutable: files('a.js', 'a.js'), assets: files('a.js') };
		expect(precacheUrls(twice, worker)).toEqual([
			'https://example.test/a.js',
			'https://example.test/200.html'
		]);
	});

	it('leaves out host settings and dotfiles from the assets', () => {
		const hosted = {
			immutable: files('_app/immutable/a.js'),
			assets: files('_redirects', '.htaccess', '.well-known/x.json', 'icons/_draft.png')
		};
		expect(precacheUrls(hosted, worker)).toEqual([
			'https://example.test/_app/immutable/a.js',
			'https://example.test/200.html'
		]);
	});

	it('is empty without build files, as under the dev server', () => {
		expect(precacheUrls({ immutable: [], assets: build.assets }, worker)).toEqual([]);
	});
});
