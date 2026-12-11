import { expect, test } from '@playwright/test';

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

test('importing a valid export confirms it and selects the imported level', async ({ page }) => {
	await page.goto('/settings');

	await page.getByLabel('Import progress').setInputFiles(exportFile(validExport));

	await expect(page.getByText('Progress imported')).toBeVisible();
	await expect(
		page.getByRole('group', { name: 'Level' }).getByRole('radio', { name: 'A2' })
	).toBeChecked();
});
