import { describe, expect, it } from 'vitest';
import { httpCacheMode, precacheUrls, responseToStore } from '#lib/offline/cache.ts';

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

describe('httpCacheMode', () => {
	it('takes hashed build files from the HTTP cache', () => {
		expect(httpCacheMode('https://example.test/_app/immutable/a.js')).toBe('default');
	});

	it('fetches everything else past it', () => {
		expect(httpCacheMode('https://example.test/200.html')).toBe('reload');
		expect(httpCacheMode('https://example.test/icons/icon.png')).toBe('reload');
	});
});

describe('responseToStore', () => {
	const version = '123';
	const shell = 'https://example.test/200.html';
	const script = 'https://example.test/a.js';
	const html = (body: string) => new Response(body, { headers: { 'content-type': 'text/html' } });
	const page = () => html('<script>version: "123"</script>');

	it('keeps a file that loaded', async () => {
		const response = new Response('x', { headers: { 'content-type': 'text/javascript' } });
		expect(await (await responseToStore(script, response, version)).text()).toBe('x');
	});

	it('refuses a file that did not load', async () => {
		const missing = new Response('', { status: 404 });
		await expect(responseToStore(script, missing, version)).rejects.toThrow(script);
	});

	it('refuses a page served in place of a file', async () => {
		await expect(responseToStore(script, page(), version)).rejects.toThrow(script);
	});

	it('keeps the shell of this version', async () => {
		const stored = await responseToStore(shell, page(), version);
		expect(await stored.text()).toContain('version: "123"');
		expect(stored.headers.get('content-type')).toBe('text/html');
	});

	it('refuses the shell of another version', async () => {
		const other = html('<script>version: "1234"</script>');
		await expect(responseToStore(shell, other, version)).rejects.toThrow(shell);
	});

	it('stores a redirected response as one that was not redirected', async () => {
		const redirected = Object.defineProperty(page(), 'redirected', { value: true });
		expect((await responseToStore(shell, redirected, version)).redirected).toBe(false);
	});
});
