import { expect, test } from '@playwright/test';
import { gradeCards, makeCardsDue } from './seed.ts';

test('the empty review page links back home, first on the page', async ({ page }) => {
	await page.goto('/review');
	await expect(page.getByText('Nothing to review')).toBeVisible();

	await page.locator('main > :first-child').getByRole('link', { name: 'Back to home' }).click();

	await expect(page).toHaveURL('/');
});

test('due cards are reviewed and then nothing is left', async ({ page }) => {
	await makeCardsDue(page);
	await page.goto('/review');
	await expect(page.getByTestId('progress')).toHaveText('4 items left');

	await gradeCards(page, 4);

	await expect(page.getByTestId('reviewed')).toHaveText('4 reviewed');
	await page.reload();
	await expect(page.getByText('Nothing to review')).toBeVisible();
});
