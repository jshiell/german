import { expect, test } from '@playwright/test';
import { gradeCards } from './seed.ts';
import { ENGLISH, GERMAN, setVoices, spoken, stubSpeech } from './speech.ts';

const BROT = { text: 'das Brot', voice: 'Anna', lang: 'de-DE' };

test.describe('with a German voice from the start', () => {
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

	test('the example can be heard once the answer is out', async ({ page }) => {
		await page.goto('/flashcards/a1-food/study');
		const hear = page.getByRole('button', { name: 'Hear example' });
		await expect(page.getByRole('button', { name: 'Reveal' })).toBeVisible();
		await expect(hear).toHaveCount(0);

		await page.getByRole('button', { name: 'Reveal' }).click();
		await hear.click();

		expect((await spoken(page)).map(({ text }) => text)).toEqual(['Ich esse Brot.']);
	});

	test('a verb forms card says the verb, not its forms', async ({ page }) => {
		await page.goto('/flashcards/b1-verbs/study');
		await gradeCards(page, 2);
		await expect(page.getByTestId('cue')).toBeVisible();
		await page.getByRole('button', { name: 'Reveal' }).click();

		await page.getByRole('button', { name: 'Hear word' }).click();

		expect((await spoken(page)).map(({ text }) => text)).toEqual(['gehen']);
	});
});

test.describe('voices that are late or missing', () => {
	const hear = { name: 'Hear word' };

	test('a voice that arrives after load adds the button, and takes it when it goes', async ({
		page
	}) => {
		await stubSpeech(page, { voices: [] });
		await page.goto('/flashcards/a1-food/study');
		await expect(page.getByTestId('front')).toHaveText('das Brot');
		await expect(page.getByRole('button', hear)).toHaveCount(0);

		await setVoices(page, [GERMAN]);
		await expect(page.getByRole('button', hear)).toBeVisible();

		await setVoices(page, [ENGLISH]);
		await expect(page.getByRole('button', hear)).toHaveCount(0);
	});

	test('there is no button without a German voice', async ({ page }) => {
		await stubSpeech(page, { voices: [ENGLISH] });
		await page.goto('/flashcards/a1-food/study');

		await expect(page.getByTestId('front')).toHaveText('das Brot');
		await expect(page.getByRole('button', hear)).toHaveCount(0);
	});

	test('a browser that cannot announce new voices still speaks', async ({ page }) => {
		const errors: Error[] = [];
		page.on('pageerror', (error) => errors.push(error));
		await stubSpeech(page, { listeners: false });
		await page.goto('/flashcards/a1-food/study');

		await page.getByRole('button', hear).click();

		expect((await spoken(page)).map(({ text }) => text)).toEqual(['das Brot']);
		expect(errors).toEqual([]);
	});
});
