import { expect, test, type Page } from '@playwright/test';
import { spoken, stubSpeech } from './speech.ts';

const box = (page: Page) => page.getByRole('searchbox', { name: 'Search' });

test('a word is found by its meaning', async ({ page }) => {
	await page.goto('/search');
	await expect(box(page)).toBeFocused();

	await box(page).fill('bread');

	await expect(page.getByRole('status')).toHaveText('1 word');
	await expect(page.getByRole('listitem')).toContainText(['das Brot']);
});

test('a search that finds nothing says so', async ({ page }) => {
	await page.goto('/search');
	await expect(box(page)).toBeFocused();

	await box(page).fill('qqqq');

	await expect(page.getByRole('status')).toHaveText('No matches');
	await expect(page.getByRole('listitem')).toHaveCount(0);
});

test('pressing Enter stays on the results', async ({ page }) => {
	await page.goto('/search');
	await expect(box(page)).toBeFocused();
	await box(page).fill('bread');

	await box(page).press('Enter');

	await expect(page.getByRole('status')).toHaveText('1 word');
	await expect(box(page)).toHaveValue('bread');
});

const row = (page: Page, headword: string) =>
	page.getByRole('listitem').filter({ has: page.getByText(headword, { exact: true }) });

test('a word opens to its plural, topic and example', async ({ page }) => {
	await page.goto('/search');
	await expect(box(page)).toBeFocused();
	await box(page).fill('brot');
	const brot = row(page, 'das Brot');
	const summary = brot.locator('summary');
	await expect(summary).toContainText('bread');
	await expect(summary).toContainText('A1');
	await expect(brot.getByTestId('plural')).toBeHidden();
	expect((await summary.boundingBox())?.height).toBeGreaterThanOrEqual(44);

	await summary.click();

	await expect(brot.getByTestId('plural')).toHaveText('Plural: die Brote');
	await expect(brot.getByTestId('topic')).toHaveText('Topic: food');
	await expect(brot.getByTestId('example-de')).toHaveText('Ich esse Brot.');
	await expect(brot.getByTestId('example-en')).toHaveText('I eat bread.');
});

test('a verb opens to its forms', async ({ page }) => {
	await page.goto('/search');
	await expect(box(page)).toBeFocused();
	await box(page).fill('gehen');
	const gehen = row(page, 'gehen');

	await gehen.locator('summary').click();

	await expect(gehen.getByTestId('forms')).toHaveText('geht · ging · ist gegangen');
});

test('a grammar result leads to its point', async ({ page }) => {
	await page.goto('/search');
	await expect(box(page)).toBeFocused();
	await box(page).fill('word order');

	await page.getByRole('link', { name: 'word order' }).click();

	await expect(page).toHaveURL(/\/grammar\/e2e-order$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('word order');
});

test('a form from the glossary shows its definition', async ({ page }) => {
	await page.goto('/search');
	await expect(box(page)).toBeFocused();

	await box(page).fill('bin');

	await expect(page.getByTestId('glossary-match')).toHaveText('bin (sein, ich form): am');
});

test('a result can be heard, word and example', async ({ page }) => {
	await stubSpeech(page);
	await page.goto('/search');
	await expect(box(page)).toBeFocused();
	await box(page).fill('brot');
	const brot = row(page, 'das Brot');
	await brot.locator('summary').click();

	const word = brot.getByRole('button', { name: 'Hear word' });
	const example = brot.getByRole('button', { name: 'Hear example' });
	await expect(word).toHaveAccessibleDescription('das Brot');
	await expect(example).toHaveAccessibleDescription('das Brot');
	await word.click();
	await example.click();

	expect((await spoken(page)).map(({ text }) => text)).toEqual(['das Brot', 'Ich esse Brot.']);
});

test('going back from a point restores the query and its results', async ({ page }) => {
	await page.goto('/search');
	await expect(box(page)).toBeFocused();
	await box(page).pressSequentially('word order');
	await expect(page).toHaveURL(/\/search\?q=word%20order$/);
	await expect(box(page)).toBeFocused();
	await page.getByRole('link', { name: 'word order' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('word order');

	await page.goBack();

	await expect(page.getByRole('link', { name: 'word order' })).toBeVisible();
	await expect(box(page)).toHaveValue('word order');
	await expect(box(page)).not.toBeFocused();
});

test('a query in the address is searched, and clearing the box clears the address', async ({
	page
}) => {
	await page.goto('/search?q=brot');
	await expect(box(page)).toHaveValue('brot');
	await expect(row(page, 'das Brot')).toBeVisible();

	await box(page).fill('');

	await expect(page).toHaveURL(/\/search$/);
});
