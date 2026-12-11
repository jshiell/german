import { expect, test } from '@playwright/test';

test('home page links to the settings page', async ({ page }) => {
	await page.goto('/');

	await page.getByRole('link', { name: 'Settings' }).click();

	await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
});

test('home page links to the flashcards', async ({ page }) => {
	await page.goto('/');

	await page.getByRole('link', { name: 'Flashcards' }).click();

	await expect(page.getByRole('heading', { level: 1, name: 'Flashcards' })).toBeVisible();
});

test('home page links to the grammar browser', async ({ page }) => {
	await page.goto('/');

	await page.getByRole('link', { name: 'Grammar' }).click();

	await expect(page.getByRole('heading', { level: 1, name: 'Grammar' })).toBeVisible();
});

test('home page shows the title and the four levels', async ({ page }) => {
	await page.goto('/');

	await expect(page.getByRole('heading', { level: 1, name: 'German Review' })).toBeVisible();
	await expect(page.getByRole('listitem')).toHaveText(['A1', 'A2', 'B1', 'B2']);
});
