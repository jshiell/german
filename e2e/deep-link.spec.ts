import { expect, test } from '@playwright/test';

test('a deep link loads the app and shows the not-found page', async ({ page }) => {
	const response = await page.goto('/flashcards/a1-food');

	expect(response?.status()).toBe(200);
	await expect(page.getByText('Page not found')).toBeVisible();
});
