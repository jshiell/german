import { expect, test, type Page } from '@playwright/test';
import { gradeCards, importRecords, suspendedCard } from './seed.ts';

// The page is English, so German needs its own `lang` for a screen reader to read it as German.

/** Grades the three German-to-English cards of `a1-food`, so that an English front is next. */
async function reachEnglishCards(page: Page) {
	await page.goto('/flashcards/a1-food/study');
	await expect(page.getByTestId('front')).toHaveText('das Brot');
	await gradeCards(page, 3);
	await expect(page.getByTestId('front')).toHaveText('bread');
}

test('a German card front is marked German, its English back is not', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');
	await expect(page.getByTestId('front')).toHaveAttribute('lang', 'de');

	await page.getByRole('button', { name: 'Reveal' }).click();

	await expect(page.getByTestId('back')).toHaveText('bread');
	await expect(page.getByTestId('back')).not.toHaveAttribute('lang');
});

test('a German card back is marked German, its English front is not', async ({ page }) => {
	await reachEnglishCards(page);
	await expect(page.getByTestId('front')).not.toHaveAttribute('lang');

	await page.getByRole('button', { name: 'Reveal' }).click();

	await expect(page.getByTestId('back')).toHaveAttribute('lang', 'de');
});

test('the answer box of a typed gap is marked German', async ({ page }) => {
	await page.goto('/grammar/e2e-haben/practice');

	await expect(page.getByLabel('Answer')).toHaveAttribute('lang', 'de');
});

test('a gap sentence, its options and the filled sentence are marked German', async ({ page }) => {
	await page.goto('/grammar/e2e-sein/practice');
	await expect(page.getByTestId('sentence')).toHaveAttribute('lang', 'de');
	await page.getByLabel('Answer').fill('bin');
	await page.getByRole('button', { name: 'Check' }).click();
	await expect(page.getByTestId('filled')).toHaveAttribute('lang', 'de');
	await page.getByRole('button', { name: 'Next' }).click();

	const options = page.getByRole('group', { name: 'Options' }).getByRole('button');
	await expect(options).toHaveCount(4);
	for (const option of await options.all()) await expect(option).toHaveAttribute('lang', 'de');
});

test('word-order tiles are marked German before and after they are picked', async ({ page }) => {
	await page.goto('/grammar/e2e-order/practice');
	const words = page.getByRole('group', { name: 'Words' });
	await expect(words.getByRole('button')).toHaveCount(4);
	for (const tile of await words.getByRole('button').all()) {
		await expect(tile).toHaveAttribute('lang', 'de');
	}

	await words.getByRole('button', { name: 'heute' }).click();

	const picked = page.getByRole('group', { name: 'Your sentence' }).getByRole('button');
	await expect(picked).toHaveAttribute('lang', 'de');
});

test.describe('German quoted in feedback', () => {
	const quoted = (page: Page) => page.getByTestId('feedback').locator('[lang="de"]');

	async function typeAnswer(page: Page, answer: string) {
		await page.getByLabel('Answer').fill(answer);
		await page.getByRole('button', { name: 'Check' }).click();
	}

	async function typeCardAnswer(page: Page, answer: string) {
		await reachEnglishCards(page);
		await page.getByRole('checkbox', { name: 'Typed' }).check();
		await typeAnswer(page, answer);
	}

	test('both answers after a wrong typed card', async ({ page }) => {
		await typeCardAnswer(page, 'Käse');

		await expect(quoted(page)).toHaveText(['Käse', 'das Brot']);
	});

	test('not the English "nothing" after an empty one', async ({ page }) => {
		await typeCardAnswer(page, '');

		await expect(page.getByTestId('typed')).toHaveText('nothing');
		await expect(quoted(page)).toHaveText(['das Brot']);
	});

	test('the expected word of an answer accepted with a note', async ({ page }) => {
		await page.goto('/grammar/e2e-sein/practice');
		await typeAnswer(page, 'Bin');

		await expect(quoted(page)).toHaveText(['bin']);
	});

	test('both words after a wrong choice', async ({ page }) => {
		await page.goto('/grammar/e2e-sein/practice');
		await typeAnswer(page, 'bin');
		await page.getByRole('button', { name: 'Next' }).click();

		await page.getByRole('button', { name: 'seid' }).click();

		await expect(quoted(page)).toHaveText(['seid', 'bist']);
	});

	test('both sentences after a wrong word order', async ({ page }) => {
		await page.goto('/grammar/e2e-order/practice');
		const words = page.getByRole('group', { name: 'Words' });
		for (const name of ['heute', 'ich', 'lese', 'ein Buch']) {
			await words.getByRole('button', { name }).click();
		}
		await page.getByRole('button', { name: 'Check' }).click();

		await expect(quoted(page)).toHaveText(['Heute ich lese ein Buch', 'Heute lese ich ein Buch.']);
	});
});

test('the gender drill marks its noun and articles as German', async ({ page }) => {
	await page.goto('/flashcards/b1-endings/gender');
	await expect(page.getByTestId('lemma')).toHaveAttribute('lang', 'de');
	const articles = page.getByRole('group', { name: 'Article' }).getByRole('button');
	await expect(articles).toHaveCount(3);
	for (const article of await articles.all()) await expect(article).toHaveAttribute('lang', 'de');

	await page.getByRole('button', { name: 'der', exact: true }).click();

	await expect(page.getByTestId('feedback').locator('[lang="de"]')).toHaveText(['der', 'die']);
	const note = page.getByRole('status').getByText('Nouns ending in').locator('[lang="de"]');
	await expect(note).toHaveText(['-ung', 'die']);
});

test('the English of a gap hint is marked English', async ({ page }) => {
	await page.goto('/grammar/e2e-cue/practice');
	const sentence = page.getByTestId('sentence');
	await expect(sentence.locator('[lang="en"]')).toHaveText(['present']);
	expect((await sentence.textContent())?.trim()).toBe('Ich ___ ein Buch. (lesen, present)');

	await page.getByLabel('Answer').fill('lese');
	await page.getByRole('button', { name: 'Check' }).click();
	await expect(page.getByTestId('filled').locator('[lang="en"]')).toHaveText(['present']);
});

test('the gender note marks its noun and article as German', async ({ page }) => {
	await page.goto('/grammar/e2e-haben/practice');
	await page.getByLabel('Answer').fill('wrong');
	await page.getByRole('button', { name: 'Check' }).click();

	await expect(page.getByTestId('gender-note').locator('[lang="de"]')).toHaveText([
		'Hunger',
		'der Hunger'
	]);
	expect(await page.getByTestId('gender-note').textContent()).toBe(
		'Hunger is masculine (der Hunger)'
	);
});

test('a suspended card marks a German front, and not an English one or a note', async ({
	page
}) => {
	await importRecords(page, [
		suspendedCard('e2e-gehen', 'de-en'),
		suspendedCard('e2e-gehen', 'en-de'),
		suspendedCard('e2e-gehen', 'forms')
	]);
	await page.goto('/flashcards/b1-verbs');
	const fronts = page.getByRole('listitem').locator('span[id]');
	await expect(fronts).toHaveText(['gehen', 'to go', 'gehen (verb forms)']);

	await expect(fronts.nth(0).locator('[lang="de"]')).toHaveText(['gehen']);
	await expect(fronts.nth(1).locator('[lang="de"]')).toHaveCount(0);
	await expect(fronts.nth(2).locator('[lang="de"]')).toHaveText(['gehen']);
	expect((await fronts.nth(2).textContent())?.trim()).toBe('gehen (verb forms)');
});

test('the line under a clicked word marks its German and stays one line', async ({ page }) => {
	await page.goto('/grammar/e2e-sein/practice');
	await page.getByLabel('Answer').fill('bin');
	await page.getByRole('button', { name: 'Check' }).click();
	const filled = page.getByTestId('filled');
	await filled.getByRole('button', { name: 'bin' }).click();

	const line = page.locator('[data-testid="filled"] + [data-testid="definition"] > span');
	await expect(line).toHaveText('bin (sein, ich form): am');
	await expect(line.locator('[lang="de"]')).toHaveText(['bin', 'sein', 'ich']);
	expect((await line.textContent())?.trim()).toBe('bin (sein, ich form): am');
	const word = await line.locator('[lang="de"]').first().boundingBox();
	const last = await line.locator('[lang="de"]').last().boundingBox();
	expect(last!.y).toBe(word!.y);
});

test('an explanation marks its German and shows no stars', async ({ page }) => {
	await page.goto('/grammar/e2e-haben');
	const explanation = page.getByTestId('explanation');

	await expect(explanation.locator('[lang="de"]')).toHaveText(['haben: ich habe, du hast.']);
	await expect(explanation).not.toContainText('*');
	expect((await explanation.locator('p').first().textContent())?.trim()).toBe(
		'haben: ich habe, du hast.'
	);
});
