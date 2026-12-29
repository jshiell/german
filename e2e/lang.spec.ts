import { expect, test, type Page } from '@playwright/test';
import { gradeCards } from './seed.ts';

// The page is English, so German needs its own `lang` for a screen reader to read it as German.

/** Grades the three German-to-English cards of `a1-food`, so that an English front is next. */
async function reachEnglishCards(page: Page) {
	await page.goto('/flashcards/a1-food/study');
	await expect(page.getByTestId('front')).toHaveText('das Brot');
	await gradeCards(page, 3);
	await expect(page.getByTestId('front')).toHaveText('bread');
}

test('a German card front is marked German, its English back is not', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');
	await expect(page.getByTestId('front')).toHaveAttribute('lang', 'de');

	await page.getByRole('button', { name: 'Reveal' }).click();

	await expect(page.getByTestId('back')).toHaveText('bread');
	await expect(page.getByTestId('back')).not.toHaveAttribute('lang');
});

test('a German card back is marked German, its English front is not', async ({ page }) => {
	await reachEnglishCards(page);
	await expect(page.getByTestId('front')).not.toHaveAttribute('lang');

	await page.getByRole('button', { name: 'Reveal' }).click();

	await expect(page.getByTestId('back')).toHaveAttribute('lang', 'de');
});

test('the answer box of a typed gap is marked German', async ({ page }) => {
	await page.goto('/grammar/e2e-haben/practice');

	await expect(page.getByLabel('Answer')).toHaveAttribute('lang', 'de');
});

test('a gap sentence, its options and the filled sentence are marked German', async ({ page }) => {
	await page.goto('/grammar/e2e-sein/practice');
	await expect(page.getByTestId('sentence')).toHaveAttribute('lang', 'de');
	await page.getByLabel('Answer').fill('bin');
	await page.getByRole('button', { name: 'Check' }).click();
	await expect(page.getByTestId('filled')).toHaveAttribute('lang', 'de');
	await page.getByRole('button', { name: 'Next' }).click();

	const options = page.getByRole('group', { name: 'Options' }).getByRole('button');
	await expect(options).toHaveCount(4);
	for (const option of await options.all()) await expect(option).toHaveAttribute('lang', 'de');
});

test('word-order tiles are marked German before and after they are picked', async ({ page }) => {
	await page.goto('/grammar/e2e-order/practice');
	const words = page.getByRole('group', { name: 'Words' });
	await expect(words.getByRole('button')).toHaveCount(4);
	for (const tile of await words.getByRole('button').all()) {
		await expect(tile).toHaveAttribute('lang', 'de');
	}

	await words.getByRole('button', { name: 'heute' }).click();

	const picked = page.getByRole('group', { name: 'Your sentence' }).getByRole('button');
	await expect(picked).toHaveAttribute('lang', 'de');
});
