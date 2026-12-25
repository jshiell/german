import { expect, test, type Page } from '@playwright/test';
import { gradeCards, reviewLogCount, SEED_TIME } from './seed.ts';

const CUE = 'Verb forms (er/sie/es)';

/** Grades the two meaning cards of `b1-verbs`, so that the forms card is next. */
async function studyToFormsCard(page: Page) {
	await page.goto('/flashcards/b1-verbs/study');
	for (const front of ['gehen', 'to go']) {
		await expect(page.getByTestId('front')).toHaveText(front);
		await expect(page.getByTestId('cue')).toHaveCount(0);
		await gradeCards(page, 1);
	}
}

test('a verb forms card follows the meaning cards, asks under its cue and saves a grade', async ({
	page
}) => {
	await studyToFormsCard(page);

	await expect(page.getByTestId('cue')).toHaveText(CUE);
	await expect(page.getByTestId('front')).toHaveText('gehen');
	await expect(page.getByTestId('front')).toHaveAttribute('lang', 'de');
	const reveal = page.getByRole('button', { name: 'Reveal' });
	await expect(reveal).toHaveAccessibleDescription(`${CUE} gehen`);
	await reveal.click();

	await expect(page.getByTestId('back')).toHaveText('geht · ging · ist gegangen');
	await expect(page.getByTestId('back')).toHaveAttribute('lang', 'de');
	await page.getByRole('button', { name: 'Easy' }).click();

	await expect(page.getByTestId('reviewed')).toHaveText('3 reviewed');
	expect(await reviewLogCount(page)).toBe(3);
});

const BOXES = ['Present (er/sie/es)', 'Past', 'Perfect'];

async function typeForms(page: Page, answers: string[]) {
	for (const [i, answer] of answers.entries()) {
		await page.getByLabel(BOXES[i]!, { exact: true }).fill(answer);
	}
	await page.getByRole('button', { name: 'Check' }).click();
}

async function openTypedFormsCard(page: Page) {
	await studyToFormsCard(page);
	await page.getByRole('checkbox', { name: 'Typed' }).check();
	await expect(page.getByLabel('Past', { exact: true })).toBeVisible();
}

test('each typed box is described by the cue and the verb', async ({ page }) => {
	await openTypedFormsCard(page);

	for (const box of BOXES) {
		await expect(page.getByLabel(box, { exact: true })).toHaveAccessibleDescription(`${CUE} gehen`);
	}
});

test('the letter buttons insert into the box last used', async ({ page }) => {
	await openTypedFormsCard(page);
	const past = page.getByLabel('Past', { exact: true });
	await past.fill('g');

	await page.getByRole('button', { name: 'ü' }).click();

	await expect(past).toHaveValue('gü');
	await expect(past).toBeFocused();
	await expect(page.getByLabel(BOXES[0]!, { exact: true })).toHaveValue('');
});

test('a wrong box has its own feedback line, saves nothing and can be overridden', async ({
	page
}) => {
	await openTypedFormsCard(page);

	await typeForms(page, ['geht', 'gehte', 'ist gegangen']);

	const lines = page.getByTestId('feedback');
	await expect(lines).toHaveText([
		'Present: Correct',
		/^Past: Wrong\. You wrote gehte\. Expected ging$/,
		'Perfect: Correct'
	]);
	await expect(lines.nth(1).getByTestId('typed')).toHaveText('gehte');
	await expect(lines.nth(1).getByTestId('expected')).toHaveText('ging');
	expect(await reviewLogCount(page)).toBe(2);

	await page.getByRole('button', { name: 'I was right' }).click();

	// A first Good brings the card straight back.
	await expect(page.getByLabel('Past', { exact: true })).toHaveValue('');
	await expect(lines).toHaveCount(0);
	expect(await reviewLogCount(page)).toBe(3);
});

test('all boxes right saves a Good, and the card comes back with empty boxes', async ({ page }) => {
	await openTypedFormsCard(page);

	await typeForms(page, ['er geht', 'ging', 'ist gegangen']);

	await expect(page.getByTestId('feedback')).toHaveText([
		'Present: Correct',
		'Past: Correct',
		'Perfect: Correct'
	]);
	expect(await reviewLogCount(page)).toBe(3);
	await page.getByRole('button', { name: 'Next' }).click();

	for (const box of BOXES) {
		await expect(page.getByLabel(box, { exact: true })).toHaveValue('');
	}
});

test('a forms card can be typed in a review', async ({ page }) => {
	await page.clock.install({ time: new Date(SEED_TIME) });
	await page.goto('/flashcards/b1-verbs/study');
	await gradeCards(page, 3);
	await expect(page.getByTestId('reviewed')).toHaveText('3 reviewed');
	await page.clock.fastForward(60 * 24 * 3600 * 1000);

	await page.goto('/review');
	await expect(page.getByTestId('progress')).toHaveText('3 items left');
	for (let i = 0; i < 2 && (await page.getByTestId('cue').count()) === 0; i++) {
		await gradeCards(page, 1);
		await expect(page.getByTestId('progress')).toHaveText(`${2 - i} item${i ? '' : 's'} left`);
	}
	await page.getByRole('checkbox', { name: 'Typed' }).check();
	await typeForms(page, ['geht', 'ging', 'ist gegangen']);

	await expect(page.getByTestId('feedback')).toHaveCount(3);
	await expect(page.getByRole('button', { name: 'Next' })).toBeVisible();
});
