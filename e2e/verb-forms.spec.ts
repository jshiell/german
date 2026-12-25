import { expect, test, type Page } from '@playwright/test';
import { gradeCards, reviewLogCount } from './seed.ts';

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
