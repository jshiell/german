import { expect, test } from '@playwright/test';

test('the empty review page links back home, first on the page', async ({ page }) => {
	await page.goto('/review');
	await expect(page.getByText('Nothing to review')).toBeVisible();

	await page.locator('main > :first-child').getByRole('link', { name: 'Back to home' }).click();

	await expect(page).toHaveURL('/');
});
