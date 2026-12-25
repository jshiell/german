import { expect, test } from '@playwright/test';
import { importMisses } from './seed.ts';

test.use({ timezoneId: 'UTC' });

const BROT = 'card:e2e-brot:de-en';
const HABEN = 'point:e2e-haben';
/** Brot missed three times and haben twice. */
const MISSES = [BROT, BROT, BROT, HABEN, HABEN];

test('the words and grammar points missed often are listed', async ({ page }) => {
	await importMisses(page, MISSES);
	await page.goto('/weak-spots');

	await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Words', 'Grammar points']);
	await expect(page.getByRole('listitem')).toHaveText([
		'das Brot → bread, missed 3 times',
		'haben in the present tense, missed 2 times'
	]);
	await expect(page.getByRole('link', { name: 'haben in the present tense' })).toHaveAttribute(
		'href',
		'/grammar/e2e-haben'
	);
});

test('with nothing missed the page says so', async ({ page }) => {
	await page.goto('/weak-spots');

	await expect(page.getByText('No weak spots')).toBeVisible();
	await expect(page.getByRole('heading', { level: 2 })).toHaveCount(0);
});
