import { expect, test, type Browser, type Page } from '@playwright/test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createSyncHandler } from '../deploy/sync/documents.ts';
import { pages } from './pages.ts';
import { breakStorage, recordCount, repairStorage } from './seed.ts';
import { serve } from './serve.ts';

const CODE = /^([0-9A-HJKMNP-TV-Z]{4}-){3}[0-9A-HJKMNP-TV-Z]{4}$/;

let dir: string;
let server: Awaited<ReturnType<typeof serve>>;

/** The built site with a real sync service behind it, empty for each test. */
test.beforeEach(async () => {
	dir = mkdtempSync(join(tmpdir(), 'german-sync-'));
	server = await serve('build', createSyncHandler({ dir }));
});

test.afterEach(async () => {
	await server.stop();
	rmSync(dir, { recursive: true, force: true });
});

const startSyncing = (page: Page) => page.getByRole('button', { name: 'Start syncing' }).click();

test('starting to sync shows a code and when it synced, also after a reload', async ({ page }) => {
	await page.goto(`${server.url}/settings`);
	await startSyncing(page);

	await expect(page.getByTestId('sync-code')).toHaveText(CODE);
	await expect(page.getByText(/^Last synced: /)).toBeVisible();
	await expect(page.getByText('Anyone who has it can read and change your progress')).toBeVisible();
	const code = await page.getByTestId('sync-code').textContent();

	await page.reload();
	await expect(page.getByTestId('sync-code')).toHaveText(code!);
	await expect(page.getByText(/^Last synced: /)).toBeVisible();
});

test.describe('the last sync time', () => {
	test.use({ timezoneId: 'UTC', locale: 'de-DE' });

	test('reads like the site’s other dates, whatever the browser’s locale', async ({ page }) => {
		await page.clock.setFixedTime('2026-06-09T14:05:00Z');
		await page.goto(`${server.url}/settings`);
		await startSyncing(page);

		await expect(page.getByText('Last synced: Tue 9 Jun, 14:05')).toBeVisible();
	});
});

test('a site with no sync service says so', async ({ page }) => {
	await page.goto('/settings');
	await startSyncing(page);

	await expect(page.getByRole('alert')).toHaveText('Not synced: This site has no sync service.');
	await expect(page.getByTestId('sync-code')).toHaveCount(0);
});

/** Another device: its own storage, on the same site. */
async function device(browser: Browser) {
	const context = await browser.newContext();
	const page = await context.newPage();
	await page.goto(`${server.url}/settings`);
	return page;
}

const radio = (page: Page, group: string, name: string) =>
	page.getByRole('group', { name: group }).getByRole('radio', { name, exact: true });

/** Starts syncing on `page` and returns the code it shows. */
async function codeFrom(page: Page) {
	await startSyncing(page);
	await expect(page.getByTestId('sync-code')).toHaveText(CODE);
	return (await page.getByTestId('sync-code').textContent())!;
}

async function joinWith(page: Page, code: string) {
	await page.getByLabel('Sync code from another device').fill(code);
	await page.getByRole('button', { name: 'Join' }).click();
}

test('joining with the code brings the other device’s choices across at once', async ({
	browser
}) => {
	const first = await device(browser);
	await radio(first, 'Level', 'A2').check();
	await radio(first, 'New cards a day', '20').check();
	await expect(first.getByText('Card limit saved')).toBeVisible();
	const code = await codeFrom(first);

	const second = await device(browser);
	await expect(radio(second, 'Level', 'A2')).not.toBeChecked();
	await joinWith(second, code);

	await expect(second.getByTestId('sync-code')).toHaveText(code);
	await expect(radio(second, 'Level', 'A2')).toBeChecked();
	await expect(radio(second, 'New cards a day', '20')).toBeChecked();
});

test('a code with nothing stored under it is refused', async ({ page }) => {
	await page.goto(`${server.url}/settings`);
	await joinWith(page, '0000-0000-0000-0000');

	await expect(page.getByRole('alert')).toHaveText(
		'Not synced: No progress is stored under this code.'
	);
	await expect(page.getByTestId('sync-code')).toHaveCount(0);
});

/** Two devices syncing under one code. */
async function pair(browser: Browser) {
	const first = await device(browser);
	const code = await codeFrom(first);
	const second = await device(browser);
	await joinWith(second, code);
	await expect(second.getByTestId('sync-code')).toHaveText(code);
	return { first, second };
}

const sent = (page: Page) =>
	page.waitForResponse((response) => response.request().method() === 'PUT' && response.ok());

const syncNow = (page: Page) => page.getByRole('button', { name: 'Sync now' }).click();

test('“Sync now” on both brings a later change across', async ({ browser }) => {
	const { first, second } = await pair(browser);

	await radio(first, 'Level', 'B1').check();
	await expect(first.getByText('Level saved')).toBeVisible();
	const arrived = sent(first);
	await syncNow(first);
	await arrived;
	await syncNow(second);

	await expect(radio(second, 'Level', 'B1')).toBeChecked();
});

test('“Stop syncing” brings the first form back, also after a reload', async ({ page }) => {
	await page.goto(`${server.url}/settings`);
	await codeFrom(page);

	await page.getByRole('button', { name: 'Stop syncing' }).click();
	await expect(page.getByRole('button', { name: 'Start syncing' })).toBeVisible();
	await expect(page.getByTestId('sync-code')).toHaveCount(0);

	await page.reload();
	await expect(page.getByRole('button', { name: 'Start syncing' })).toBeVisible();
	await expect(page.getByTestId('sync-code')).toHaveCount(0);
});

test('a failed “Stop syncing” says so, and can be pressed again', async ({ page }) => {
	await page.goto(`${server.url}/settings`);
	await startSyncing(page);
	await expect(page.getByText(/^Last synced: /)).toBeVisible();
	const stop = page.getByRole('button', { name: 'Stop syncing' });
	await breakStorage(page, 'delete');

	await stop.click();

	await expect(page.getByRole('alert')).toHaveText('Syncing not stopped: Quota exceeded');
	await expect(page.getByTestId('sync-code')).toHaveText(CODE);
	await repairStorage(page);
	await stop.click();

	await expect(page.getByRole('button', { name: 'Start syncing' })).toBeVisible();
	await expect(page.getByRole('alert')).toHaveCount(0);
});

test('says what starting to sync does, only while syncing is off', async ({ page }) => {
	const text =
		'Start syncing copies your progress to this site’s server and shows a code. Enter it on your other devices to share your progress, level and daily limits. Anyone who has the code can read and change them, and the server’s copy is not a backup.';
	const note = page.getByText(text);
	const start = page.getByRole('button', { name: 'Start syncing' });
	await page.goto(`${server.url}/settings`);
	await expect(note).toBeVisible();
	await expect(start).toHaveAccessibleDescription(text);

	await codeFrom(page);
	await expect(note).toHaveCount(0);

	await page.getByRole('button', { name: 'Stop syncing' }).click();
	await expect(note).toBeVisible();
});

test('the warning about importing shows only while syncing', async ({ page }) => {
	const warning = page.getByText(
		'Syncing is on, so progress from your other devices will be added back.'
	);
	await page.goto(`${server.url}/settings`);
	await expect(page.getByRole('button', { name: 'Start syncing' })).toBeVisible();
	await expect(warning).toHaveCount(0);

	await codeFrom(page);
	await expect(warning).toBeVisible();

	await page.getByRole('button', { name: 'Stop syncing' }).click();
	await expect(warning).toHaveCount(0);
});

/** Opens the study screen with a clock the test can move, and grades one card. */
async function gradeACard(page: Page) {
	await page.clock.install();
	await page.goto(`${server.url}/flashcards/a1-food/study`);
	await page.getByRole('button', { name: 'Reveal' }).click();
	await page.getByRole('button', { name: 'Easy' }).click();
	await expect.poll(() => recordCount(page)).toBe(1);
}

test('a graded card is sent 30 seconds later, and arrives when the other app opens', async ({
	browser
}) => {
	const { first, second } = await pair(browser);
	await gradeACard(first);

	const arrived = sent(first);
	await first.clock.fastForward(30_000);
	await arrived;
	await second.reload();

	await expect.poll(() => recordCount(second)).toBe(1);
});

test('going out of view sends a change, and coming online fetches it', async ({ browser }) => {
	const { first, second } = await pair(browser);
	await gradeACard(first);

	const arrived = sent(first);
	await first.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
	await arrived;
	await second.evaluate(() => window.dispatchEvent(new Event('online')));

	await expect.poll(() => recordCount(second)).toBe(1);
});

test('studying works, with no alert, while the server cannot be reached', async ({ browser }) => {
	const { first } = await pair(browser);
	await first.route(/\/sync$/, (route) => route.abort());

	await gradeACard(first);
	const tried = first.waitForEvent('requestfailed');
	await first.clock.fastForward(30_000);
	await tried;

	await expect(first.getByRole('button', { name: 'Reveal' })).toBeVisible();
	await expect(first.getByRole('alert')).toHaveCount(0);
});

test('with sync off no page asks the server', async ({ page }) => {
	test.slow();
	const asked: string[] = [];
	page.on('request', (request) => {
		if (new URL(request.url()).pathname === '/sync') asked.push(page.url());
	});

	for (const [path, , loaded] of pages) {
		await page.goto(`${server.url}${path}`);
		await expect(loaded(page)).toBeVisible();
		await page.waitForLoadState('networkidle');
	}

	expect(asked).toEqual([]);
});

test('storage that cannot be opened is not also reported as a failed sync', async ({ page }) => {
	await page.addInitScript(() => {
		indexedDB.open = () => {
			throw new Error('blocked');
		};
	});
	await page.goto('/settings');
	await expect(page.getByTestId('persistence-status')).not.toBeEmpty();

	await expect(page.getByRole('alert')).toHaveText('Progress storage is unavailable: blocked');
	await expect(page.getByRole('button', { name: 'Start syncing' })).toHaveCount(0);
});

test('an open home page shows what came in when it comes back into view', async ({ browser }) => {
	const { first, second } = await pair(browser);
	await second.getByRole('group', { name: 'Level' }).getByRole('radio', { name: 'A1' }).check();
	await expect(second.getByText('Level saved')).toBeVisible();
	await second.goto(`${server.url}/`);
	const progress = second.getByTestId('flashcards-progress');
	await expect(progress).toContainText('0 of');

	await gradeACard(first);
	const arrived = sent(first);
	await first.clock.fastForward(30_000);
	await arrived;
	await second.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

	await expect(progress).toContainText('1 of');
});
