import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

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
