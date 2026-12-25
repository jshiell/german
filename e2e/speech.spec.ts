import { expect, test } from '@playwright/test';
import { gradeCards, lastReview, makeCardsDue } from './seed.ts';
import { cancels, ENGLISH, GERMAN, setBusy, setVoices, spoken, stubSpeech } from './speech.ts';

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
		await expect(page.getByRole('button', { name: 'Hear word' })).toBeVisible();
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

test.describe('stopping what is being said', () => {
	test.beforeEach(async ({ page }) => {
		await stubSpeech(page);
		await page.goto('/flashcards/a1-food/study');
		await expect(page.getByTestId('front')).toHaveText('das Brot');
	});

	const hearWord = { name: 'Hear word' };

	test('a new press stops the last one, even one only queued', async ({ page }) => {
		await page.getByRole('button', hearWord).click();
		expect(await cancels(page)).toBe(0);

		await page.getByRole('button', hearWord).click();
		expect(await cancels(page)).toBe(1);

		await setBusy(page, { pending: true });
		await page.getByRole('button', hearWord).click();
		expect(await cancels(page)).toBe(2);
		expect(await spoken(page)).toHaveLength(3);
	});

	for (const name of ['Easy', 'I know this', 'Suspend']) {
		test(`“${name}” stops it`, async ({ page }) => {
			await page.getByRole('button', { name: 'Reveal' }).click();
			await page.getByRole('button', hearWord).click();

			await page.getByRole('button', { name }).click();

			await expect(page.getByTestId('front')).toHaveText('die Milch');
			expect(await cancels(page)).toBe(1);
		});
	}

	test('“Next” stops it', async ({ page }) => {
		await gradeCards(page, 3);
		await page.getByRole('checkbox', { name: 'Typed' }).check();
		await page.getByLabel('Answer').fill('das Brot');
		await page.getByRole('button', { name: 'Check' }).click();
		await page.getByRole('button', hearWord).click();

		await page.getByRole('button', { name: 'Next' }).click();

		await expect(page.getByTestId('front')).toHaveText('milk');
		expect(await cancels(page)).toBe(1);
	});

	test('leaving the exercise stops it', async ({ page }) => {
		await page.getByRole('button', hearWord).click();

		await page.getByRole('link', { name: 'Back to home' }).click();

		await expect(page).toHaveTitle('German Review');
		expect(await cancels(page)).toBe(1);
	});

	test('nothing is cancelled when nothing is being said', async ({ page }) => {
		await page.getByRole('button', hearWord).click();
		await setBusy(page, {});

		await gradeCards(page, 1);
		await expect(page.getByTestId('front')).toHaveText('die Milch');
		await page.getByRole('link', { name: 'Back to home' }).click();
		await expect(page).toHaveTitle('German Review');

		expect(await cancels(page)).toBe(0);
	});
});

test.describe('a grammar sentence', () => {
	const hearSentence = { name: 'Hear sentence' };

	test.beforeEach(async ({ page }) => {
		await stubSpeech(page);
		await page.goto('/grammar/e2e-cue/practice');
		await expect(page.getByTestId('sentence')).toBeVisible();
	});

	test('can be heard once it is completed, without its cue', async ({ page }) => {
		await expect(page.getByRole('button', hearSentence)).toHaveCount(0);
		await page.getByLabel('Answer').fill('lese');
		await page.getByRole('button', { name: 'Check' }).click();

		await page.getByRole('button', hearSentence).click();

		expect(await spoken(page)).toMatchObject([{ text: 'Ich lese ein Buch.', voice: 'Anna' }]);
	});

	for (const [answer, move] of [
		['lese', 'Next'],
		['lies', 'I was right']
	] as const) {
		test(`“${move}” stops it`, async ({ page }) => {
			await page.getByLabel('Answer').fill(answer);
			await page.getByRole('button', { name: 'Check' }).click();
			await page.getByRole('button', hearSentence).click();

			await page.getByRole('button', { name: move }).click();

			await expect(page.getByRole('button', hearSentence)).toHaveCount(0);
			expect(await cancels(page)).toBe(1);
		});
	}

	test('leaving the exercise stops it', async ({ page }) => {
		await page.getByLabel('Answer').fill('lese');
		await page.getByRole('button', { name: 'Check' }).click();
		await page.getByRole('button', hearSentence).click();

		await page.getByRole('link', { name: 'Back to home' }).click();

		await expect(page).toHaveTitle('German Review');
		expect(await cancels(page)).toBe(1);
	});
});

test.describe('listen mode', () => {
	const listen = { name: 'Listen' };
	const hearWord = { name: 'Hear word' };

	test.beforeEach(async ({ page }) => {
		await stubSpeech(page);
		await page.goto('/flashcards/a1-food/study');
		await gradeCards(page, 3);
		await expect(page.getByTestId('front')).toHaveText('bread');
	});

	test('asks for the word that is heard, saying nothing until asked', async ({ page }) => {
		await expect(page.getByRole('button', hearWord)).toHaveCount(0);

		await page.getByRole('checkbox', listen).check();

		await expect(page.getByTestId('front')).toHaveText('bread');
		await expect(page.getByLabel('Answer')).toBeVisible();
		expect(await spoken(page)).toEqual([]);
		await page.getByRole('button', hearWord).click();
		expect(await spoken(page)).toMatchObject([{ text: 'das Brot' }]);
	});

	test('a right answer is saved as good', async ({ page }) => {
		await page.getByRole('checkbox', listen).check();

		await page.getByLabel('Answer').fill('das Brot');
		await page.getByRole('button', { name: 'Check' }).click();

		await expect(page.getByRole('button', { name: 'Next' })).toBeVisible();
		expect(await lastReview(page)).toMatchObject({ key: 'card:e2e-brot:en-de', grade: 'good' });
		await expect(page.getByRole('checkbox', listen)).toHaveCount(0);
	});

	test('another word with the same meaning was not heard', async ({ page }) => {
		await page.getByRole('checkbox', listen).check();

		await page.getByLabel('Answer').fill('der Laib');
		await page.getByRole('button', { name: 'Check' }).click();

		await expect(page.getByTestId('feedback')).toContainText('Wrong.');
	});

	test('a wrong answer can be overridden', async ({ page }) => {
		await page.getByRole('checkbox', listen).check();

		await page.getByLabel('Answer').fill('die Milch');
		await page.getByRole('button', { name: 'Check' }).click();

		await expect(page.getByRole('button', { name: 'I was right' })).toBeVisible();
		await page.getByRole('button', { name: 'I was right' }).click();
		await expect(page.getByTestId('front')).toHaveText('milk');
		expect(await lastReview(page)).toMatchObject({ key: 'card:e2e-brot:en-de', grade: 'good' });
	});

	test('the tick holds on the next card, and unticked leaves the Typed choice', async ({
		page
	}) => {
		await page.getByRole('checkbox', listen).check();
		await page.getByLabel('Answer').fill('das Brot');
		await page.getByRole('button', { name: 'Check' }).click();
		await page.getByRole('button', { name: 'Next' }).click();

		await expect(page.getByTestId('front')).toHaveText('milk');
		await expect(page.getByRole('checkbox', listen)).toBeChecked();
		await expect(page.getByLabel('Answer')).toHaveValue('');
		await expect(page.getByRole('checkbox', { name: 'Typed' })).not.toBeChecked();

		await page.getByRole('checkbox', listen).uncheck();

		await expect(page.getByLabel('Answer')).toHaveCount(0);
		await expect(page.getByRole('button', { name: 'Reveal' })).toBeVisible();
	});

	test('can be worked from the keyboard', async ({ page }) => {
		const box = page.getByRole('checkbox', listen);
		const answer = page.getByLabel('Answer');
		const hear = page.getByRole('button', hearWord);
		await box.focus();
		await expect(box).toBeFocused();
		await page.keyboard.press('Space');
		await expect(answer).toBeFocused();

		await page.keyboard.press('Shift+Tab');
		await expect(hear).toBeFocused();
		await page.keyboard.press('Enter');
		expect(await spoken(page)).toHaveLength(1);
		await expect(hear).toBeFocused();

		await page.keyboard.press('Tab');
		await expect(answer).toBeFocused();
		await page.keyboard.type('das Brot');
		await page.keyboard.press('Enter');
		await expect(page.getByRole('button', { name: 'Next' })).toBeFocused();
	});

	test('a press with the mouse leaves the focus in the answer box', async ({ page }) => {
		await page.getByRole('checkbox', listen).check();
		await expect(page.getByLabel('Answer')).toBeFocused();

		await page.getByRole('button', hearWord).click();

		expect(await spoken(page)).toHaveLength(1);
		await expect(page.getByLabel('Answer')).toBeFocused();
	});

	test('the box and the answer field go when the voice does', async ({ page }) => {
		await page.getByRole('checkbox', listen).check();
		await expect(page.getByLabel('Answer')).toBeVisible();

		await setVoices(page, [ENGLISH]);

		await expect(page.getByLabel('Answer')).toHaveCount(0);
		await expect(page.getByRole('checkbox', listen)).toHaveCount(0);
		await expect(page.getByRole('button', hearWord)).toHaveCount(0);
		await expect(page.getByRole('button', { name: 'Reveal' })).toBeVisible();
	});

	test('there is no box without a German voice', async ({ page }) => {
		await expect(page.getByRole('checkbox', listen)).toBeVisible();

		await setVoices(page, [ENGLISH]);

		await expect(page.getByRole('checkbox', listen)).toHaveCount(0);
		await expect(page.getByRole('checkbox', { name: 'Typed' })).toBeVisible();
	});
});

test('listen mode works in a review', async ({ page }) => {
	await stubSpeech(page);
	await makeCardsDue(page);
	await page.goto('/review');
	await gradeCards(page, 2);
	await expect(page.getByTestId('front')).toHaveText('table');

	await page.getByRole('checkbox', { name: 'Listen' }).check();
	await page.getByRole('button', { name: 'Hear word' }).click();
	await page.getByLabel('Answer').fill('der Tisch');
	await page.getByRole('button', { name: 'Check' }).click();
	await page.getByRole('button', { name: 'Next' }).click();

	expect(await spoken(page)).toMatchObject([{ text: 'der Tisch' }]);
	await expect(page.getByTestId('front')).toHaveText('lamp');
	await expect(page.getByRole('checkbox', { name: 'Listen' })).toBeChecked();
});
