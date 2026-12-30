import { expect, test, type Page } from '@playwright/test';
import { clickTwice, reviewLogCount } from './seed.ts';

const sentence = (page: Page) => page.getByRole('group', { name: 'Your sentence' });
const words = (page: Page) => page.getByRole('group', { name: 'Words' });
const check = (page: Page) => page.getByRole('button', { name: 'Check' });

async function build(page: Page, ...tiles: string[]) {
	for (const tile of tiles) {
		await words(page).getByRole('button', { name: tile, exact: true }).first().click();
	}
}

test('a sentence is built from its words and checked', async ({ page }) => {
	await page.goto('/grammar/e2e-order/practice');
	await expect(page.getByTestId('order-prompt')).toHaveText('Today I am reading a book.');
	await expect(words(page).getByRole('button')).toHaveText(['ein Buch', 'ich', 'heute', 'lese']);
	await expect(check(page)).toBeDisabled();

	await build(page, 'heute', 'lese', 'ich', 'ein Buch');

	await expect(sentence(page).getByRole('button')).toHaveText(['Heute', 'lese', 'ich', 'ein Buch']);
	await expect(words(page).getByRole('button')).toHaveCount(0);
	await clickTwice(check(page));
	await expect(page.getByTestId('feedback')).toHaveText('Correct');
	await expect(page.getByTestId('filled')).toHaveText('Heute lese ich ein Buch.');
	expect(await reviewLogCount(page)).toBe(1);

	await page.getByRole('button', { name: 'Next' }).click();

	await expect(words(page).getByRole('button')).toHaveText([
		'schlafe',
		'ich',
		'und',
		'lese',
		'ich'
	]);
	await expect(sentence(page).getByRole('button')).toHaveCount(0);
	await expect(check(page)).toBeDisabled();
});

test('a word tapped in the sentence goes back to the words', async ({ page }) => {
	await page.goto('/grammar/e2e-order/practice');
	await expect(page.getByTestId('order-prompt')).toBeVisible();
	await build(page, 'heute', 'lese', 'ich', 'ein Buch');
	await expect(check(page)).toBeEnabled();

	await sentence(page).getByRole('button', { name: 'lese' }).click();

	await expect(sentence(page).getByRole('button')).toHaveText(['Heute', 'ich', 'ein Buch']);
	await expect(words(page).getByRole('button')).toHaveText(['lese']);
	await expect(check(page)).toBeDisabled();
});

test('a wrong order shows the sentence built', async ({ page }) => {
	await page.goto('/grammar/e2e-order/practice');
	await expect(page.getByTestId('order-prompt')).toBeVisible();
	await build(page, 'heute', 'ich', 'lese', 'ein Buch');

	await check(page).click();

	await expect(page.getByTestId('feedback')).toHaveText(
		'Wrong. You built Heute ich lese ein Buch. Expected Heute lese ich ein Buch.'
	);
});

test('a wrong order is not saved until moved on from, and can count as right', async ({ page }) => {
	await page.goto('/grammar/e2e-order/practice');
	await expect(page.getByTestId('order-prompt')).toBeVisible();
	await build(page, 'heute', 'ich', 'lese', 'ein Buch');
	await check(page).click();
	await expect(page.getByTestId('feedback')).toContainText('Wrong');
	expect(await reviewLogCount(page)).toBe(0);

	await page.getByRole('button', { name: 'I was right' }).click();
	await expect(words(page).getByRole('button')).toHaveCount(5);
	expect(await reviewLogCount(page)).toBe(1);
	await build(page, 'ich', 'lese', 'und', 'ich', 'schlafe');
	await check(page).click();
	await page.getByRole('button', { name: 'Next' }).click();

	await expect(page.getByTestId('grade-counts')).toContainText('Again 0, Hard 0, Good 2, Easy 0');
});

// Near the left edge, so that the word that slides into its place is under the pointer too.
const nearLeftEdge = { position: { x: 5, y: 5 } };

test('a double click on a word adds only that word', async ({ page }) => {
	await page.goto('/grammar/e2e-order/practice');
	await expect(words(page).getByRole('button')).toHaveCount(4);

	await words(page).getByRole('button', { name: 'ein Buch' }).dblclick(nearLeftEdge);

	await expect(sentence(page).getByRole('button')).toHaveText(['Ein Buch']);
	await expect(words(page).getByRole('button')).toHaveText(['ich', 'heute', 'lese']);
});

// Android counts two quick taps on neighbouring words as one series, so the count alone is not enough.
test('a quick second press on another word adds it', async ({ page }) => {
	await page.goto('/grammar/e2e-order/practice');
	await expect(words(page).getByRole('button')).toHaveCount(4);
	const first = (await words(page).getByRole('button', { name: 'ein Buch' }).boundingBox())!;
	await words(page).getByRole('button', { name: 'ein Buch' }).click();
	await expect(sentence(page).getByRole('button')).toHaveText(['Ein Buch']);

	const other = (await words(page).getByRole('button', { name: 'lese' }).boundingBox())!;
	const x = other.x + other.width / 2;
	expect(x - (first.x + first.width / 2)).toBeGreaterThan(44);
	await page.mouse.move(x, other.y + other.height / 2);
	await page.mouse.down({ clickCount: 2 });
	await page.mouse.up({ clickCount: 2 });

	await expect(sentence(page).getByRole('button')).toHaveText(['Ein Buch', 'lese']);
});

test('a double click in the sentence takes back only that word', async ({ page }) => {
	await page.goto('/grammar/e2e-order/practice');
	await build(page, 'heute', 'lese', 'ich');
	await expect(sentence(page).getByRole('button')).toHaveText(['Heute', 'lese', 'ich']);

	await sentence(page).getByRole('button', { name: 'Heute' }).dblclick(nearLeftEdge);

	await expect(sentence(page).getByRole('button')).toHaveText(['Lese', 'ich']);
	await expect(words(page).getByRole('button')).toHaveText(['ein Buch', 'heute']);
});
