import { expect, test, type Page } from '@playwright/test';
import { cpSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { serve } from './serve.ts';

test.use({ serviceWorkers: 'allow' });

const running: Array<Awaited<ReturnType<typeof serve>>> = [];

/** A server that is stopped after the test, whether or not the test stops it first. */
async function start(dir: string) {
	const server = await serve(dir);
	running.push(server);
	return server;
}

test.afterEach(async () => {
	await Promise.all(running.splice(0).map((server) => server.stop()));
});

/** Waits until the worker has stored the app and controls the page. */
async function takenOver(page: Page) {
	await page.evaluate(async () => {
		await navigator.serviceWorker.ready;
		if (!navigator.serviceWorker.controller)
			await new Promise((resolve) =>
				navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true })
			);
	});
}

/** The version the controlling worker answers with. */
const runningVersion = (page: Page): Promise<string> =>
	page.evaluate(async () => (await (await fetch('/_app/version.json')).json()).version);

/** Rewrites a built site as the next version of itself. */
function redeploy(dir: string) {
	const version: string = JSON.parse(readFileSync(join(dir, '_app/version.json'), 'utf8')).version;
	const next = `${version}-next`;
	for (const name of readdirSync(dir, { recursive: true, encoding: 'utf8' })) {
		if (!/\.(js|json|html)$/.test(name)) continue;
		const file = join(dir, name);
		writeFileSync(file, readFileSync(file, 'utf8').replaceAll(version, next));
	}
	return { version, next };
}

test('the app runs with its server gone, and keeps what was studied', async ({ page }) => {
	const server = await start('build');
	await page.goto(server.url);
	await takenOver(page);
	await server.stop();

	await page.goto(`${server.url}/settings`);
	await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
	await page.goto(`${server.url}/grammar/e2e-haben`);
	await expect(page).toHaveTitle('haben in the present tense – German Review');
	await page.goto(`${server.url}/zz-nope`);
	await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();

	await page.goto(`${server.url}/flashcards/a1-food/study`);
	await page.getByRole('button', { name: 'Reveal' }).click();
	await page.getByRole('button', { name: 'Good' }).click();
	await expect(page.getByRole('button', { name: 'Reveal' })).toBeVisible();

	await page.goto(server.url);
	await page.reload();
	await expect(page.getByText('Streak: 1 day')).toBeVisible();
});

test('a new version waits until the app is closed, then replaces the old one', async ({
	context,
	page
}, testInfo) => {
	const dir = testInfo.outputPath('site');
	cpSync('build', dir, { recursive: true });
	const server = await start(dir);
	await page.goto(server.url);
	await takenOver(page);

	const { version, next } = redeploy(dir);
	await page.evaluate(async () => (await navigator.serviceWorker.ready).update());
	await expect
		.poll(() => page.evaluate(async () => !!(await navigator.serviceWorker.ready).waiting))
		.toBe(true);
	expect(await runningVersion(page)).toBe(version);
	await page.close();

	// Activation follows the last page closing, but not at once; a page opened before it keeps
	// the new worker waiting, so each attempt closes its page again.
	await expect(async () => {
		const reopened = await context.newPage();
		await reopened.goto(server.url);
		try {
			expect(await runningVersion(reopened)).toBe(next);
			expect(await reopened.evaluate(() => caches.keys())).toEqual([`german-${next}`]);
		} finally {
			await reopened.close();
		}
	}).toPass({ timeout: 15_000 });
});

// Kit checks the version on a page with an error status, and reloads if the server has a newer
// one. The old worker would serve the same old shell again, so it answers that check itself.
test('a page not found after a deploy does not reload for ever', async ({ page }, testInfo) => {
	const dir = testInfo.outputPath('site');
	cpSync('build', dir, { recursive: true });
	const server = await start(dir);
	await page.goto(server.url);
	await takenOver(page);
	redeploy(dir);

	let loads = 0;
	page.on('load', () => loads++);
	await page.goto(`${server.url}/zz-nope`);

	await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
	expect(loads).toBe(1);
});

/** The size of an image the page can load, as `192x192`. */
const imageSize = (page: Page, url: string) =>
	page.evaluate(async (source) => {
		const image = await createImageBitmap(await (await fetch(source)).blob());
		return `${image.width}x${image.height}`;
	}, url);

test('the app can be installed, with icons that load offline', async ({ page }) => {
	const server = await start('build');
	await page.goto(`${server.url}/flashcards/a1-food/study`);
	await takenOver(page);
	await server.stop();

	const href = (selector: string) =>
		page.locator(selector).evaluate((link: HTMLLinkElement) => link.href);
	const manifestUrl = await href('link[rel="manifest"]');
	const manifest = await page.evaluate(async (url) => (await fetch(url)).json(), manifestUrl);

	expect(manifest).toMatchObject({
		name: 'German Review',
		short_name: 'German Review',
		start_url: '.',
		scope: '.',
		display: 'standalone',
		background_color: '#f6f6f3',
		theme_color: '#f6f6f3'
	});
	expect(manifest.icons).toMatchObject([
		{ sizes: '192x192', purpose: 'any' },
		{ sizes: '512x512', purpose: 'any' },
		{ sizes: '512x512', purpose: 'maskable' }
	]);
	for (const icon of manifest.icons)
		expect(await imageSize(page, new URL(icon.src, manifestUrl).href)).toBe(icon.sizes);
	expect(await imageSize(page, await href('link[rel="apple-touch-icon"]'))).toBe('180x180');
});
