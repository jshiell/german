import { expect, test, type Page } from '@playwright/test';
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
