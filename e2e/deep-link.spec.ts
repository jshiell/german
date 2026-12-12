import { expect, test } from '@playwright/test';

test('a deep link loads the app and shows the not-found page', async ({ page }) => {
	const response = await page.goto('/nope/a1-food');

	expect(response?.status()).toBe(200);
	await expect(page.getByText('Page not found')).toBeVisible();
});

test('a trailing slash is dropped from the address', async ({ page }) => {
	await page.goto('/settings/');

	await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
	expect(new URL(page.url()).pathname).toBe('/settings');
});
