import { expect, test, type Page } from '@playwright/test';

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

const DAY = 24 * 60 * 60 * 1000;

async function reviewHaben(page: Page) {
	await page.goto('/grammar/e2e-haben/practice');
	await page.getByLabel('Answer').fill('habe');
	await page.getByRole('button', { name: 'Check' }).click();
	await expect(page.getByTestId('feedback')).toHaveText('Correct');
}

test.describe('the streak', () => {
	test.use({ timezoneId: 'Europe/Berlin' });

	test('counts consecutive days of review and resets after a missed day', async ({ page }) => {
		await page.clock.install({ time: new Date('2026-06-01T10:00:00Z') });
		await page.goto('/');
		await expect(page.getByTestId('dashboard')).toBeVisible();
		await expect(page.getByTestId('streak')).toHaveText('Streak: 0 days');

		await reviewHaben(page);
		await page.goto('/');
		await expect(page.getByTestId('streak')).toHaveText('Streak: 1 day');

		await page.clock.fastForward(DAY);
		await page.reload();
		await expect(page.getByTestId('streak')).toHaveText('Streak: 1 day');

		await reviewHaben(page);
		await page.goto('/');
		await expect(page.getByTestId('streak')).toHaveText('Streak: 2 days');

		await page.clock.fastForward(2 * DAY);
		await page.reload();
		await expect(page.getByTestId('dashboard')).toBeVisible();
		await expect(page.getByTestId('streak')).toHaveText('Streak: 0 days');
	});
});
