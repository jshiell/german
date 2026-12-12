import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

/** Each page is scanned only once content that loads in `onMount` is on screen. */
const pages: [path: string, loaded: (page: Page) => Locator][] = [
	['/', (page) => page.getByTestId('dashboard')],
	['/settings', (page) => page.getByRole('heading', { level: 1, name: 'Settings' })],
	['/flashcards', (page) => page.getByRole('heading', { level: 1, name: 'Flashcards' })],
	['/flashcards/a1-food', (page) => page.getByRole('heading', { level: 1 })],
	['/flashcards/a1-food/study', (page) => page.getByTestId('front')],
	['/flashcards/a1-food/gender', (page) => page.getByTestId('lemma')],
	['/grammar', (page) => page.getByRole('heading', { level: 1, name: 'Grammar' })],
	['/grammar/e2e-haben', (page) => page.getByRole('heading', { level: 1 })],
	['/grammar/e2e-haben/practice', (page) => page.getByTestId('sentence')],
	['/grammar/practice', (page) => page.getByText('Choose your level')],
	['/zz-nope', (page) => page.getByRole('heading', { level: 1, name: 'Page not found' })]
];

for (const [path, loaded] of pages) {
	test(`${path} has no axe violations`, async ({ page }) => {
		await page.goto(path);
		await expect(loaded(page)).toBeVisible();

		const { violations } = await new AxeBuilder({ page })
			.disableRules(['document-title'])
			.analyze();

		expect(violations.map((violation) => violation.id)).toEqual([]);
	});
}
