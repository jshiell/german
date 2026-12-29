import { expect, test } from '@playwright/test';
import {
	breakStorage,
	gradeCards,
	importRecords,
	makeCardsDue,
	repairStorage,
	scheduledBrot,
	SEED_TIME
} from './seed.ts';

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

test.describe('in UTC', () => {
	test.use({ timezoneId: 'UTC' });

	test('a card due later today is offered now', async ({ page }) => {
		await page.clock.setFixedTime(new Date(SEED_TIME));
		await importRecords(page, [scheduledBrot(1, '2026-06-01T18:00:00.000Z')]);

		await page.goto('/review');

		await expect(page.getByTestId('progress')).toHaveText('1 item left');
	});
});

test('a due point is reviewed among the cards, and repeats with its next sentence', async ({
	page
}) => {
	await makeCardsDue(page, { sein: true });
	await page.goto('/review');
	await expect(page.getByTestId('progress')).toHaveText('5 items left');
	await expect(page.getByTestId('sentence')).toHaveText('Ich ___ müde.');

	await page.getByLabel('Answer').fill('bist');
	await page.getByRole('button', { name: 'Check' }).click();
	await expect(page.getByTestId('feedback')).toBeVisible();
	await page.getByRole('button', { name: 'Next' }).click();
	await gradeCards(page, 4);

	await expect(page.getByTestId('sentence')).toHaveText('Du ___ mein Freund.');
});

test('a suspended card leaves the review without counting', async ({ page }) => {
	await makeCardsDue(page);
	await page.goto('/review');
	await expect(page.getByTestId('progress')).toHaveText('4 items left');

	await page.getByRole('button', { name: 'Suspend' }).click();
	await expect(page.getByTestId('progress')).toHaveText('3 items left');
	await gradeCards(page, 3);

	await expect(page.getByTestId('reviewed')).toHaveText('3 reviewed');
	await page.reload();
	await expect(page.getByText('Nothing to review')).toBeVisible();
});

test('the typed toggle stays on across a point', async ({ page }) => {
	await makeCardsDue(page, { sein: true });
	await page.goto('/review');
	const typed = page.getByRole('checkbox', { name: 'Typed' });
	const front = page.getByTestId('front');
	async function answerTyped(answer: string) {
		await page.getByLabel('Answer').fill(answer);
		await page.getByRole('button', { name: 'Check' }).click();
		await page.getByRole('button', { name: 'Next' }).click();
	}

	await expect(page.getByTestId('sentence')).toHaveText('Ich ___ müde.');
	await answerTyped('bist');
	await gradeCards(page, 2);
	await expect(front).toHaveText('table');
	await typed.check();
	await answerTyped('Tisch');
	await expect(front).toHaveText('lamp');
	await answerTyped('nope');
	await expect(page.getByTestId('sentence')).toHaveText('Du ___ mein Freund.');
	await page.getByRole('button', { name: 'bist' }).click();
	await page.getByRole('button', { name: 'Next' }).click();

	await expect(front).toHaveText('lamp');
	await expect(typed).toBeChecked();
});

test('a grade that cannot be saved keeps the item, and can be given again', async ({ page }) => {
	await makeCardsDue(page);
	await page.goto('/review');
	await expect(page.getByTestId('progress')).toHaveText('4 items left');
	await page.getByRole('button', { name: 'Reveal' }).click();
	await breakStorage(page, 'put');

	await page.getByRole('button', { name: 'Good' }).click();

	await expect(page.getByRole('alert')).toHaveText('Not saved, try again: Quota exceeded');
	await expect(page.getByTestId('progress')).toHaveText('4 items left');
	await repairStorage(page);
	await page.getByRole('button', { name: 'Good' }).click();

	await expect(page.getByTestId('progress')).toHaveText('3 items left');
	await expect(page.getByRole('alert')).toHaveCount(0);
});
