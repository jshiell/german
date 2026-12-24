import { expect, test, type Page } from '@playwright/test';

// The states of the pages that need the stored level before they can show anything.

async function chooseLevel(page: Page, level: string) {
	await page.goto('/settings');
	await page.getByRole('group', { name: 'Level' }).getByRole('radio', { name: level }).check();
	await expect(page.getByText('Level saved')).toBeVisible();
}

const pages = [
	{ path: '/flashcards', purpose: 'see your decks' },
	{ path: '/grammar', purpose: 'see grammar points' },
	{ path: '/grammar/practice', purpose: 'practise grammar' }
];

for (const { path, purpose } of pages) {
	test(`${path} asks for a level when none is stored`, async ({ page }) => {
		await page.goto(path);

		const ask = page.getByText(`Choose your level in Settings to ${purpose}.`);
		await expect(ask).toBeVisible();
		await expect(ask.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings');
		await expect(page.getByRole('alert')).toHaveCount(0);
	});

	test(`${path} says when storage cannot be read`, async ({ page }) => {
		await page.addInitScript(() => {
			IDBObjectStore.prototype.get = () => {
				throw new DOMException('Quota exceeded', 'QuotaExceededError');
			};
		});

		await page.goto(path);

		await expect(page.getByRole('alert')).toHaveText(
			'Progress storage is unavailable: Quota exceeded'
		);
		await expect(page.getByText('Choose your level')).toHaveCount(0);
	});
}

const lists = [
	{ path: '/flashcards', empty: 'No decks at this level yet.' },
	{ path: '/grammar', empty: 'No grammar points at this level yet.' }
];

for (const { path, empty } of lists) {
	test(`${path} heads its list with the stored level`, async ({ page }) => {
		await chooseLevel(page, 'A1');

		await page.goto(path);

		await expect(page.getByRole('heading', { level: 2, name: 'Level A1' })).toBeVisible();
	});

	test(`${path} says when the level has nothing yet`, async ({ page }) => {
		await chooseLevel(page, 'B2');

		await page.goto(path);

		await expect(page.getByText(empty)).toBeVisible();
	});
}
