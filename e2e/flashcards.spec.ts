import { expect, test, type Page } from '@playwright/test';

async function chooseLevel(page: Page, level: string) {
	await page.goto('/settings');
	await page.getByRole('group', { name: 'Level' }).getByRole('radio', { name: level }).check();
	await expect(page.getByText('Level saved')).toBeVisible();
}

test('the deck browser lists the decks of the chosen level', async ({ page }) => {
	await chooseLevel(page, 'A1');
	await page.goto('/flashcards');

	await page.getByRole('link', { name: 'food' }).click();

	await expect(page).toHaveURL('/flashcards/a1-food');
});

test('without a level the deck browser points to settings', async ({ page }) => {
	await page.goto('/flashcards');

	await page.getByRole('link', { name: 'Settings' }).click();

	await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
});
