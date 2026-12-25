import { expect, test } from '@playwright/test';
import { gradeCards } from './seed.ts';
import { spoken, stubSpeech } from './speech.ts';

const BROT = { text: 'das Brot', voice: 'Anna', lang: 'de-DE' };

test.beforeEach(async ({ page }) => {
	await stubSpeech(page);
});

test('a German word on screen can be heard before the answer', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');
	await expect(page.getByTestId('front')).toHaveText('das Brot');

	await page.getByRole('button', { name: 'Hear word' }).click();

	expect(await spoken(page)).toEqual([BROT]);
});

test('an English prompt offers the word only after the answer', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');
	await gradeCards(page, 3);
	await expect(page.getByTestId('front')).toHaveText('bread');
	const hear = page.getByRole('button', { name: 'Hear word' });
	await expect(page.getByRole('button', { name: 'Reveal' })).toBeVisible();
	await expect(hear).toHaveCount(0);

	await page.getByRole('button', { name: 'Reveal' }).click();
	await hear.click();

	expect(await spoken(page)).toEqual([BROT]);
});

test('a verb forms card says the verb, not its forms', async ({ page }) => {
	await page.goto('/flashcards/b1-verbs/study');
	await gradeCards(page, 2);
	await expect(page.getByTestId('cue')).toBeVisible();
	await page.getByRole('button', { name: 'Reveal' }).click();

	await page.getByRole('button', { name: 'Hear word' }).click();

	expect((await spoken(page)).map(({ text }) => text)).toEqual(['gehen']);
});
