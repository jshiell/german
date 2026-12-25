import { expect, test, type Page } from '@playwright/test';

const box = (page: Page) => page.getByRole('searchbox', { name: 'Search' });

test('a word is found by its meaning', async ({ page }) => {
	await page.goto('/search');
	await expect(box(page)).toBeFocused();

	await box(page).fill('bread');

	await expect(page.getByRole('status')).toHaveText('1 word');
	await expect(page.getByRole('listitem')).toContainText(['das Brot']);
});

test('a search that finds nothing says so', async ({ page }) => {
	await page.goto('/search');
	await expect(box(page)).toBeFocused();

	await box(page).fill('qqqq');

	await expect(page.getByRole('status')).toHaveText('No matches');
	await expect(page.getByRole('listitem')).toHaveCount(0);
});

test('pressing Enter stays on the results', async ({ page }) => {
	await page.goto('/search');
	await expect(box(page)).toBeFocused();
	await box(page).fill('bread');

	await box(page).press('Enter');

	await expect(page.getByRole('status')).toHaveText('1 word');
	await expect(box(page)).toHaveValue('bread');
});
