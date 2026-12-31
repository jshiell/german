import { expect, test } from '@playwright/test';
import { fixRandom, importMisses, recordCount, reviewLogCount } from './seed.ts';

test.use({ timezoneId: 'UTC' });

const BROT = 'card:e2e-brot:de-en';
const HABEN = 'point:e2e-haben';
/** Brot missed three times and haben twice. */
const MISSES = [BROT, BROT, BROT, HABEN, HABEN];
const RULE = 'Missed 2 or more times in the last 30 days, most missed first.';

test('the words and grammar points missed often are listed', async ({ page }) => {
	await importMisses(page, MISSES);
	await page.goto('/weak-spots');

	await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Words', 'Grammar points']);
	await expect(page.getByText(RULE)).toBeVisible();
	await expect(page.getByRole('listitem')).toHaveText([
		'das Brot → bread, missed 3 times',
		'haben in the present tense'
	]);
	await expect(
		page.getByRole('link', { name: 'das Brot → bread, missed 3 times' })
	).toHaveAttribute('href', '/search?q=Brot');
	await expect(page.getByRole('link', { name: 'haben in the present tense' })).toHaveAttribute(
		'href',
		'/grammar/e2e-haben'
	);
});

test('with nothing missed the page says so', async ({ page }) => {
	await page.goto('/weak-spots');

	await expect(page.getByText('No weak spots')).toBeVisible();
	await expect(page.getByText(RULE)).toHaveCount(0);
	await expect(page.getByRole('heading', { level: 2 })).toHaveCount(0);
});

test('practice shows a card that offers nothing that would save', async ({ page }) => {
	await fixRandom(page, 0);
	await importMisses(page, MISSES);
	await page.goto('/weak-spots');

	await page.getByRole('button', { name: 'Practise these' }).click();

	await expect(page.getByTestId('front')).toHaveText('das Brot');
	await expect(page.getByRole('button', { name: 'Suspend' })).toHaveCount(0);
	await page.getByRole('button', { name: 'Reveal' }).click();
	await expect(page.getByTestId('back')).toHaveText('bread');
	await expect(page.getByRole('button', { name: 'I know this' })).toHaveCount(0);
});

test('a whole practice repeats a miss and saves nothing', async ({ page }) => {
	await fixRandom(page, 0);
	await importMisses(page, MISSES);
	await page.goto('/weak-spots');
	await page.getByRole('button', { name: 'Practise these' }).click();

	await page.getByRole('button', { name: 'Reveal' }).click();
	await page.getByRole('button', { name: 'Again' }).click();
	await expect(page.getByTestId('sentence')).toHaveText('Ich ___ Hunger.');
	await page.getByLabel('Answer').fill('habe');
	await page.getByRole('button', { name: 'Check' }).click();
	await page.getByRole('button', { name: 'Next' }).click();
	await expect(page.getByTestId('front')).toHaveText('das Brot');
	await page.getByRole('button', { name: 'Reveal' }).click();
	await page.getByRole('button', { name: 'Good' }).click();

	await expect(page.getByTestId('reviewed')).toHaveText('3 reviewed');
	expect(await reviewLogCount(page)).toBe(MISSES.length);
	expect(await recordCount(page)).toBe(0);
	await page.reload();
	await expect(page.getByRole('listitem')).toHaveText([
		'das Brot → bread, missed 3 times',
		'haben in the present tense'
	]);
});

test('a repeated point moves on to its next sentence', async ({ page }) => {
	await fixRandom(page, 0);
	await importMisses(page, ['point:e2e-sein', 'point:e2e-sein']);
	await page.goto('/weak-spots');
	await page.getByRole('button', { name: 'Practise these' }).click();
	await expect(page.getByTestId('sentence')).toHaveText('Ich ___ müde.');

	await page.getByLabel('Answer').fill('bist');
	await page.getByRole('button', { name: 'Check' }).click();
	await expect(page.getByTestId('feedback')).toBeVisible();
	await page.getByRole('button', { name: 'Next' }).click();

	await expect(page.getByTestId('sentence')).toHaveText('Du ___ mein Freund.');
});

test('practice starts a point on a drawn sentence', async ({ page }) => {
	await fixRandom(page, 0.0000015);
	await importMisses(page, ['point:e2e-sein', 'point:e2e-sein']);
	await page.goto('/weak-spots');

	await page.getByRole('button', { name: 'Practise these' }).click();

	await expect(page.getByTestId('sentence')).toHaveText('Du ___ mein Freund.');
});

test('practice takes a drawn order and the list keeps its own', async ({ page }) => {
	// Each draw is half the one before, which turns the order round.
	await fixRandom(page, 0.5, 0.5);
	const english = 'card:e2e-brot:en-de';
	await importMisses(page, [BROT, BROT, BROT, english, english]);
	await page.goto('/weak-spots');
	await expect(page.getByRole('listitem')).toHaveText([
		'das Brot → bread, missed 3 times',
		'bread → das Brot'
	]);

	await page.getByRole('button', { name: 'Practise these' }).click();

	await expect(page.getByTestId('front')).toHaveText('bread');
});
