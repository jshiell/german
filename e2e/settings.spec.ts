import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

test('the settings page links back to the home page', async ({ page }) => {
	await page.goto('/settings');
	const home = page.getByRole('link', { name: 'Back to home' });
	await expect(home).toHaveCount(1);

	await home.click();

	await expect(page).toHaveURL('/');
	await expect(page.getByTestId('dashboard')).toBeVisible();
});

test('choosing a level saves it and keeps it after a reload', async ({ page }) => {
	await page.goto('/settings');
	const group = page.getByRole('group', { name: 'Level' });

	await group.getByRole('radio', { name: 'B1' }).check();

	await expect(page.getByText('Level saved')).toBeVisible();
	await page.reload();
	await expect(group.getByRole('radio', { name: 'B1' })).toBeChecked();
	await expect(page.getByTestId('persistence-status')).not.toBeEmpty();
});

const validExport = {
	schemaVersion: 1,
	exportedAt: '2026-01-01T00:00:00.000Z',
	settings: { level: 'A2' },
	records: [
		{
			key: 'card:essen:de-en',
			kind: 'card',
			itemId: 'essen',
			direction: 'de-en',
			suspended: false,
			schedule: { due: '2026-01-02T00:00:00.000Z' },
			updatedAt: 1000
		}
	],
	reviewLog: [{ key: 'card:essen:de-en', at: 5000, grade: 'good' }]
};

function exportFile(data: unknown) {
	return {
		name: 'progress.json',
		mimeType: 'application/json',
		buffer: Buffer.from(JSON.stringify(data))
	};
}

test('shows no export reminder before there is any progress', async ({ page }) => {
	await page.goto('/settings');

	await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
	await expect(page.getByTestId('export-reminder')).toHaveCount(0);
});

test('reminds the user to export once progress exists and was never exported', async ({ page }) => {
	await page.goto('/settings');

	await page.getByLabel('Import progress').setInputFiles(exportFile(validExport));

	await expect(page.getByTestId('export-reminder')).toBeVisible();
});

test('exporting downloads the progress and clears the reminder', async ({ page }) => {
	await page.goto('/settings');
	await page.getByLabel('Import progress').setInputFiles(exportFile(validExport));
	await expect(page.getByTestId('export-reminder')).toBeVisible();

	const downloadPromise = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Export progress' }).click();
	const download = await downloadPromise;

	const text = await readFile((await download.path()) as string, 'utf8');
	const exported = JSON.parse(text);
	expect(exported.schemaVersion).toBe(1);
	expect(exported.settings.level).toBe('A2');
	expect(exported.records.map((r: { key: string }) => r.key)).toEqual(['card:essen:de-en']);
	await expect(page.getByTestId('export-reminder')).toHaveCount(0);
});

test('the export reminder returns once the last export is more than 14 days old', async ({
	page
}) => {
	const fifteenDays = 15 * 24 * 60 * 60 * 1000;
	await page.clock.install({ time: new Date('2026-06-01T10:00:00Z') });
	await page.goto('/settings');
	await page.getByLabel('Import progress').setInputFiles(exportFile(validExport));
	await expect(page.getByTestId('export-reminder')).toBeVisible();

	const downloadPromise = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Export progress' }).click();
	await downloadPromise;
	await expect(page.getByTestId('export-reminder')).toHaveCount(0);

	await page.clock.fastForward(fifteenDays);
	await page.reload();

	await expect(page.getByTestId('export-reminder')).toBeVisible();
});

test.describe('importing a bad file', () => {
	const badFiles = [
		['an unknown key', exportFile({ ...validExport, extra: true })],
		[
			'text that is not JSON',
			{ name: 'notes.json', mimeType: 'application/json', buffer: Buffer.from('nope') }
		]
	] as const;

	for (const [label, file] of badFiles) {
		test(`shows an error and keeps the existing data for ${label}`, async ({ page }) => {
			await page.goto('/settings');
			await page.getByLabel('Import progress').setInputFiles(exportFile(validExport));
			await expect(page.getByText('Progress imported')).toBeVisible();

			await page.getByLabel('Import progress').setInputFiles(file);

			await expect(page.getByRole('alert')).toContainText('Import failed');
			await expect(page.getByText('Progress imported')).toHaveCount(0);
			await page.reload();
			await expect(
				page.getByRole('group', { name: 'Level' }).getByRole('radio', { name: 'A2' })
			).toBeChecked();
		});
	}
});

test('importing a valid export confirms it and selects the imported level', async ({ page }) => {
	await page.goto('/settings');

	await page.getByLabel('Import progress').setInputFiles(exportFile(validExport));

	await expect(page.getByText('Progress imported')).toBeVisible();
	await expect(
		page.getByRole('group', { name: 'Level' }).getByRole('radio', { name: 'A2' })
	).toBeChecked();
});
