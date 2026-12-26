import { expect, test, type Browser, type Page } from '@playwright/test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createSyncHandler } from '../deploy/sync/documents.ts';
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
