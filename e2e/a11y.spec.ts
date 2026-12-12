import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { useUpAllowance } from './seed.ts';

/** Each page is scanned only once content that loads in `onMount` is on screen. */
const pages: [path: string, title: string, loaded: (page: Page) => Locator][] = [
	['/', 'German Review', (page) => page.getByTestId('dashboard')],
	[
		'/settings',
		'Settings – German Review',
		(page) => page.getByRole('heading', { level: 1, name: 'Settings' })
	],
	[
		'/flashcards',
		'Flashcards – German Review',
		(page) => page.getByRole('heading', { level: 1, name: 'Flashcards' })
	],
	[
		'/flashcards/a1-food',
		'food – German Review',
		(page) => page.getByRole('heading', { level: 1 })
	],
	['/flashcards/a1-food/study', 'Study food – German Review', (page) => page.getByTestId('front')],
	[
		'/flashcards/a1-food/gender',
		'Gender drill food – German Review',
		(page) => page.getByTestId('lemma')
	],
	[
		'/flashcards/zz-nope',
		'Page not found – German Review',
		(page) => page.getByRole('heading', { level: 1, name: 'Page not found' })
	],
	[
		'/grammar',
		'Grammar – German Review',
		(page) => page.getByRole('heading', { level: 1, name: 'Grammar' })
	],
	[
		'/grammar/e2e-haben',
		'haben in the present tense – German Review',
		(page) => page.getByRole('heading', { level: 1 })
	],
	[
		'/grammar/e2e-haben/practice',
		'Practise haben in the present tense – German Review',
		(page) => page.getByTestId('sentence')
	],
	[
		'/grammar/practice',
		'Grammar practice – German Review',
		(page) => page.getByText('Choose your level')
	],
	[
		'/zz-nope',
		'Page not found – German Review',
		(page) => page.getByRole('heading', { level: 1, name: 'Page not found' })
	]
];

for (const [path, title, loaded] of pages) {
	test(`${path} has a title and no axe violations`, async ({ page }) => {
		await page.goto(path);
		await expect(loaded(page)).toBeVisible();

		await expect(page).toHaveTitle(title);
		const { violations } = await new AxeBuilder({ page }).analyze();

		expect(violations.map((violation) => violation.id)).toEqual([]);
	});
}

async function expectNoViolations(page: Page) {
	const { violations } = await new AxeBuilder({ page }).analyze();

	expect(violations.map((violation) => violation.id)).toEqual([]);
}

async function reviewAllCardsEasy(page: Page, count: number) {
	for (let i = 0; i < count; i++) {
		await page.getByRole('button', { name: 'Reveal' }).click();
		await page.getByRole('button', { name: 'Easy' }).click();
	}
}

test.describe('interactive states have no axe violations', () => {
	test('a revealed card', async ({ page }) => {
		await page.goto('/flashcards/a1-food/study');
		await page.getByRole('button', { name: 'Reveal' }).click();

		await expect(page.getByTestId('back')).toBeVisible();
		await expectNoViolations(page);
	});

	test('typed feedback on an English card', async ({ page }) => {
		await page.goto('/flashcards/a1-food/study');
		await reviewAllCardsEasy(page, 3);
		await page.getByRole('checkbox', { name: 'Typed' }).check();
		await page.getByLabel('Answer').fill('Brot');
		await page.getByRole('button', { name: 'Check' }).click();

		await expect(page.getByTestId('feedback')).toHaveText('Correct');
		await expectNoViolations(page);
	});

	test('a finished study session', async ({ page }) => {
		await page.goto('/flashcards/a1-food/study');
		await reviewAllCardsEasy(page, 6);

		await expect(page.getByTestId('reviewed')).toHaveText('6 reviewed');
		await expectNoViolations(page);
	});

	test.describe('with the day’s allowance used up', () => {
		test.use({ timezoneId: 'UTC' });

		test('the empty study screen with its more button', async ({ page }) => {
			await useUpAllowance(page, { kind: 'card', count: 10 });
			await page.goto('/flashcards/a1-food/study');

			await expect(page.getByRole('button', { name: 'Study more (up to 10)' })).toBeVisible();
			await expectNoViolations(page);
		});
	});

	test('gender drill feedback', async ({ page }) => {
		await page.goto('/flashcards/a1-food/gender');
		await page.getByRole('button', { name: 'das', exact: true }).click();

		await expect(page.getByTestId('feedback')).toHaveText('Correct');
		await expectNoViolations(page);
	});

	test('a grammar typed gap, its feedback, a choice gap and the finished session', async ({
		page
	}) => {
		await page.goto('/grammar/e2e-sein/practice');
		await expect(page.getByTestId('sentence')).toBeVisible();
		await expectNoViolations(page);

		await page.getByLabel('Answer').fill('bin');
		await page.getByRole('button', { name: 'Check' }).click();
		await expect(page.getByTestId('explanation')).toBeVisible();
		await expectNoViolations(page);

		await page.getByRole('button', { name: 'Next' }).click();
		const options = page.getByRole('group', { name: 'Options' });
		await expect(options).toBeVisible();
		await expectNoViolations(page);

		await options.getByRole('button', { name: 'bist' }).click();
		await page.getByRole('button', { name: 'Next' }).click();
		await expect(page.getByTestId('reviewed')).toHaveText('2 reviewed');
		await expectNoViolations(page);
	});

	test('home with a level chosen', async ({ page }) => {
		await page.goto('/settings');
		await page.getByRole('group', { name: 'Level' }).getByRole('radio', { name: 'A1' }).check();
		await expect(page.getByText('Level saved')).toBeVisible();
		await expectNoViolations(page);

		await page.goto('/');
		await expect(page.getByTestId('flashcards-progress')).toBeVisible();
		await expectNoViolations(page);
	});

	test('settings after a failed import', async ({ page }) => {
		await page.goto('/settings');
		await page.getByLabel('Import progress').setInputFiles({
			name: 'notes.json',
			mimeType: 'application/json',
			buffer: Buffer.from('nope')
		});

		await expect(page.getByRole('alert')).toContainText('Import failed');
		await expectNoViolations(page);
	});

	test('after a client-side navigation', async ({ page }) => {
		await page.goto('/');
		await page.getByRole('link', { name: 'Settings' }).click();

		await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
		await expectNoViolations(page);
	});
});
