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
