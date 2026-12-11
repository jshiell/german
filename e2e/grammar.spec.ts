import { expect, test, type Page } from '@playwright/test';

async function chooseLevel(page: Page, level: string) {
	await page.goto('/settings');
	await page.getByRole('group', { name: 'Level' }).getByRole('radio', { name: level }).check();
	await expect(page.getByText('Level saved')).toBeVisible();
}

test('the grammar browser lists the points of the chosen level', async ({ page }) => {
	await chooseLevel(page, 'A1');
	await page.goto('/grammar');

	await expect(page.getByRole('link', { name: 'haben in the present tense' })).toBeVisible();
	await page.getByRole('link', { name: 'sein in the present tense' }).click();

	await expect(page).toHaveURL('/grammar/e2e-sein');
});

test('the grammar browser offers practice of what is due', async ({ page }) => {
	await chooseLevel(page, 'A1');
	await page.goto('/grammar');

	await expect(page.getByRole('link', { name: 'Practise due' })).toHaveAttribute(
		'href',
		'/grammar/practice'
	);
});

test('the grammar browser asks for a level when none is chosen', async ({ page }) => {
	await page.goto('/grammar');

	await page.getByRole('link', { name: 'Settings' }).click();

	await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
});
