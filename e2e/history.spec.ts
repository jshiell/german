import { expect, test, type Locator, type Page } from '@playwright/test';

/** Navigates within the app: no page links to another point or deck. */
async function follow(page: Page, path: string) {
	await page.evaluate((href) => {
		const link = document.createElement('a');
		link.href = href;
		document.body.append(link);
		link.click();
		link.remove();
	}, path);
	await expect(page).toHaveURL(path);
}

/**
 * Goes home, then to `to`, then two entries back through history to the starting page.
 * Call it once that page shows its stored content, and pass the same kind of content of `to`
 * as `loaded`: a heading shows before the store has been read.
 */
async function jumpBetween(page: Page, to: string, loaded: Locator, onTo?: () => Promise<void>) {
	const from = new URL(page.url()).pathname;
	await page.evaluate(() => (document.documentElement.dataset.sameDocument = 'true'));
	await follow(page, '/');
	await expect(page.getByTestId('dashboard')).toBeVisible();
	await follow(page, to);
	await expect(loaded).toBeVisible();
	await onTo?.();

	await page.evaluate(() => history.go(-2));

	await expect(page).toHaveURL(from);
	// A full page load would start afresh, and pass without the app doing anything.
	await expect(page.locator('html')).toHaveAttribute('data-same-document', 'true');
}

test('a history jump between two points shows the right one', async ({ page }) => {
	await page.goto('/grammar/e2e-haben/practice');
	const sentence = page.getByTestId('sentence');
	await expect(sentence).toContainText('Hunger');

	await jumpBetween(page, '/grammar/e2e-sein/practice', sentence.filter({ hasText: 'müde' }));

	await expect(page.getByRole('heading', { level: 1 })).toHaveText(
		'Practise haben in the present tense'
	);
	await expect(sentence).toContainText('Hunger');
});

test('a history jump between two study pages shows the right card', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');
	const front = page.getByTestId('front');
	await expect(front).toHaveText('das Brot');

	await jumpBetween(page, '/flashcards/a2-house/study', front.filter({ hasText: 'der Tisch' }));

	await expect(front).toHaveText('das Brot');
});

test('a history jump between two deck pages shows the right suspended cards', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');
	const front = page.getByTestId('front');
	await expect(front).toHaveText('das Brot');
	await page.getByRole('button', { name: 'Suspend' }).click();
	await expect(front).toHaveText('die Milch');
	// Set-up pages are loaded afresh, so that only the jump below relies on the app.
	await page.goto('/flashcards/a2-house/study');
	await expect(front).toHaveText('der Tisch');
	await page.getByRole('button', { name: 'Suspend' }).click();
	await expect(front).toHaveText('die Lampe');
	await page.goto('/flashcards/a1-food');
	const suspended = page.getByRole('listitem');
	await expect(suspended).toContainText('das Brot');

	await jumpBetween(page, '/flashcards/a2-house', suspended.filter({ hasText: 'der Tisch' }));

	await expect(suspended).toContainText('das Brot');
});

test('a history jump between two gender drills starts the right one', async ({ page }) => {
	await page.goto('/flashcards/a1-food/gender');
	const lemma = page.getByTestId('lemma');
	const feedback = page.getByTestId('feedback');
	await expect(lemma).toHaveText('Brot');

	await jumpBetween(
		page,
		'/flashcards/a2-house/gender',
		lemma.filter({ hasText: 'Tisch' }),
		async () => {
			await page.getByRole('button', { name: 'der', exact: true }).click();
			await page.getByRole('button', { name: 'Next' }).click();
			await expect(lemma).toHaveText('Lampe');
			await page.getByRole('button', { name: 'die', exact: true }).click();
			await expect(feedback).toBeVisible();
		}
	);

	await expect(lemma).toHaveText('Brot');
	await expect(feedback).toHaveCount(0);
});
