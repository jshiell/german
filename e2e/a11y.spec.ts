import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { fakeSyncService } from './fake-sync.ts';
import { pages } from './pages.ts';
import {
	breakStorage,
	fixRandom,
	makeCardsDue,
	useUpAllowance,
	importLimits,
	importMisses,
	importRecords,
	scheduledBrot,
	scheduledSein,
	SEED_TIME
} from './seed.ts';
import { stubSpeech } from './speech.ts';

for (const colorScheme of ['light', 'dark'] as const) {
	test.describe(`${colorScheme} scheme`, () => {
		test.use({ colorScheme });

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
			test('the grammar list with a note and practice waiting', async ({ page }) => {
				await importRecords(page, [scheduledSein(1)], { level: 'A1' });
				await page.goto('/grammar');
				await expect(page.getByText('Due', { exact: true })).toBeVisible();
				await expectNoViolations(page);
			});

			test('the deck list with a note', async ({ page }) => {
				await importRecords(page, [scheduledBrot(1, SEED_TIME)], { level: 'A1' });
				await page.goto('/flashcards');
				await expect(page.getByText('1 of 6 cards started')).toBeVisible();
				await expectNoViolations(page);
			});

			test('search results, a word open and a definition', async ({ page }) => {
				await stubSpeech(page);
				await page.goto('/search');
				const box = page.getByRole('searchbox', { name: 'Search' });
				await box.fill('brot');
				await page.locator('summary').first().click();
				await expect(page.getByRole('button', { name: 'Hear word' })).toBeVisible();
				await expectNoViolations(page);

				await box.fill('bin');
				await expect(page.getByTestId('glossary-match')).toBeVisible();
				await expectNoViolations(page);
			});

			test('a revealed card', async ({ page }) => {
				await page.goto('/flashcards/a1-food/study');
				await page.getByRole('button', { name: 'Reveal' }).click();

				await expect(page.getByTestId('back')).toBeVisible();
				await expectNoViolations(page);
			});

			test('a typed card with its answer box open', async ({ page }) => {
				await page.goto('/flashcards/a1-food/study');
				await reviewAllCardsEasy(page, 3);
				await page.getByRole('checkbox', { name: 'Typed' }).check();

				await expect(page.getByRole('group', { name: 'German letters' })).toBeVisible();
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

			test('an answer accepted with a note on an English card', async ({ page }) => {
				await page.goto('/flashcards/a1-food/study');
				await reviewAllCardsEasy(page, 3);
				await page.getByRole('checkbox', { name: 'Typed' }).check();
				await page.getByLabel('Answer').fill('brot');
				await page.getByRole('button', { name: 'Check' }).click();

				await expect(page.getByTestId('feedback')).toContainText('Correct, written with');
				await expectNoViolations(page);
			});

			test('a wrong typed answer on an English card', async ({ page }) => {
				await page.goto('/flashcards/a1-food/study');
				await reviewAllCardsEasy(page, 3);
				await page.getByRole('checkbox', { name: 'Typed' }).check();
				await page.getByLabel('Answer').fill('Brod');
				await page.getByRole('button', { name: 'Check' }).click();

				await expect(page.getByTestId('typed').locator('.miss')).toHaveText(['d']);
				await expect(page.getByTestId('feedback')).toContainText('Wrong, but nearly.');
				await expectNoViolations(page);
			});

			test('a verb forms card, its boxes and their wrong feedback', async ({ page }) => {
				await page.goto('/flashcards/b1-verbs/study');
				await reviewAllCardsEasy(page, 2);
				await expect(page.getByTestId('cue')).toBeVisible();
				await page.getByRole('button', { name: 'Reveal' }).click();
				await expect(page.getByTestId('back')).toBeVisible();
				await expectNoViolations(page);

				await page.reload();
				await page.getByRole('checkbox', { name: 'Typed' }).check();
				await expect(page.getByLabel('Perfect', { exact: true })).toBeVisible();
				await expectNoViolations(page);

				await page.getByLabel('Past', { exact: true }).fill('gehte');
				await page.getByRole('button', { name: 'Check' }).click();
				await expect(page.getByTestId('feedback')).toHaveCount(3);
				await expectNoViolations(page);
			});

			test('a wrong typed grammar gap', async ({ page }) => {
				await page.goto('/grammar/e2e-sein/practice');
				await page.getByLabel('Answer').fill('bist');
				await page.getByRole('button', { name: 'Check' }).click();

				await expect(page.getByTestId('typed').locator('.miss')).toHaveText(['st']);
				await expectNoViolations(page);
			});

			test('a half-built word-order sentence and its wrong answer', async ({ page }) => {
				await page.goto('/grammar/e2e-order/practice');
				const words = page.getByRole('group', { name: 'Words' });
				for (const name of ['heute', 'ich']) await words.getByRole('button', { name }).click();
				await expectNoViolations(page);

				for (const name of ['lese', 'ein Buch']) await words.getByRole('button', { name }).click();
				await page.getByRole('button', { name: 'Check' }).click();
				await expect(page.getByRole('button', { name: 'I was right' })).toBeVisible();
				await expectNoViolations(page);
			});

			test('a wrong grammar gap with a gender note', async ({ page }) => {
				await page.goto('/grammar/e2e-haben/practice');
				await page.getByLabel('Answer').fill('hast');
				await page.getByRole('button', { name: 'Check' }).click();

				await expect(page.getByTestId('gender-note')).toBeVisible();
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

			test('speech buttons on a card and after a gap, and Listen mode', async ({ page }) => {
				await stubSpeech(page);
				await page.goto('/flashcards/a1-food/study');
				await page.getByRole('button', { name: 'Reveal' }).click();
				await expect(page.getByRole('button', { name: 'Hear example' })).toBeVisible();
				await expectNoViolations(page);

				await page.reload();
				await reviewAllCardsEasy(page, 3);
				await page.getByRole('checkbox', { name: 'Listen' }).check();
				await expect(page.getByRole('button', { name: 'Hear word' })).toBeVisible();
				await expectNoViolations(page);

				await page.goto('/grammar/e2e-sein/practice');
				await page.getByLabel('Answer').fill('bin');
				await page.getByRole('button', { name: 'Check' }).click();
				await expect(page.getByRole('button', { name: 'Hear sentence' })).toBeVisible();
				await expectNoViolations(page);
			});

			test('home with the study more button', async ({ page }) => {
				await importLimits(page, { cards: 0, points: 0 });
				await page.goto('/');
				await expect(page.getByRole('button', { name: /^Study more/ })).toBeVisible();
				await expectNoViolations(page);
			});

			test('the introduction to a new grammar point', async ({ page }) => {
				await page.goto('/settings');
				await page.getByRole('radio', { name: 'A1' }).check();
				await expect(page.getByText('Level saved')).toBeVisible();
				await page.goto('/grammar/practice');
				await expect(page.getByRole('button', { name: 'Start' })).toBeFocused();
				await expectNoViolations(page);
			});

			test('gender drill feedback', async ({ page }) => {
				await page.goto('/flashcards/a1-food/gender');
				await page.getByRole('button', { name: 'das', exact: true }).click();

				await expect(page.getByTestId('feedback')).toHaveText('Correct');
				await expectNoViolations(page);

				await page.getByRole('button', { name: 'Next' }).click();
				await page.getByRole('button', { name: 'der', exact: true }).click();
				await expect(page.getByTestId('feedback')).toContainText('Wrong.');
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
				await page.locator('summary', { hasText: 'Explanation' }).click();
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

			test('a card and a gap sentence with a definition open', async ({ page }) => {
				await page.goto('/flashcards/a1-food/study');
				await page.getByRole('button', { name: 'Reveal' }).click();
				await page.getByTestId('example-de').getByRole('button', { name: 'Brot' }).click();
				await expect(page.getByText('das Brot: bread')).toBeVisible();
				await expectNoViolations(page);

				await page.goto('/grammar/e2e-haben/practice');
				await page.getByTestId('sentence').getByRole('button', { name: 'Hunger' }).click();
				await expect(page.getByText('Hunger: hunger')).toBeVisible();
				await expectNoViolations(page);
			});

			test.describe('with weak spots', () => {
				test.use({ timezoneId: 'UTC' });

				test('the list, a revealed card and gap feedback in practice', async ({ page }) => {
					await fixRandom(page, 0);
					const keys = ['card:e2e-brot:de-en', 'point:e2e-haben'];
					await importMisses(page, [...keys, ...keys]);
					await page.goto('/weak-spots');
					await expect(page.getByRole('listitem')).toHaveCount(2);
					await expectNoViolations(page);

					await page.getByRole('button', { name: 'Practise these' }).click();
					await page.getByRole('button', { name: 'Reveal' }).click();
					await expect(page.getByTestId('back')).toBeVisible();
					await expectNoViolations(page);

					await page.getByRole('button', { name: 'Easy' }).click();
					await page.getByLabel('Answer').fill('hast');
					await page.getByRole('button', { name: 'Check' }).click();
					await expect(page.getByTestId('feedback')).toBeVisible();
					await expectNoViolations(page);
				});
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

			test('home with a level that could not be saved', async ({ page }) => {
				await page.goto('/');
				const a2 = page.getByRole('button', { name: 'A2' });
				await expect(a2).toBeEnabled();
				await breakStorage(page, 'put');
				await a2.click();

				await expect(page.getByRole('alert')).toContainText('Level not saved');
				await expectNoViolations(page);
			});

			test('home with the forecast table', async ({ page }) => {
				await page.clock.setFixedTime(new Date(SEED_TIME));
				await importRecords(page, [scheduledBrot(1, '2026-06-02T18:00:00.000Z')]);

				await page.goto('/');

				await expect(page.getByRole('table')).toBeVisible();
				await expectNoViolations(page);
			});

			test('a gap with feedback and a revealed card in a review', async ({ page }) => {
				await makeCardsDue(page, { sein: true });
				await page.goto('/review');
				await page.getByLabel('Answer').fill('bin');
				await page.getByRole('button', { name: 'Check' }).click();
				await page.locator('summary', { hasText: 'Explanation' }).click();
				await expect(page.getByTestId('explanation')).toBeVisible();
				await expectNoViolations(page);

				await page.getByRole('button', { name: 'Next' }).click();
				await page.getByRole('button', { name: 'Reveal' }).click();
				await expect(page.getByTestId('back')).toBeVisible();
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

			test('settings with sync on, and with a sync that failed', async ({ page }) => {
				await fakeSyncService(page);
				await page.goto('/settings');
				await page.getByRole('button', { name: 'Start syncing' }).click();
				await expect(page.getByText(/^Last synced: /)).toBeVisible();
				await expectNoViolations(page);

				await page.route(/\/sync$/, (route) => route.abort());
				await page.getByRole('button', { name: 'Sync now' }).click();
				await expect(page.getByRole('alert')).toContainText('Not synced');
				await expectNoViolations(page);
			});

			test('after a client-side navigation', async ({ page }) => {
				await page.goto('/');
				await page.getByRole('link', { name: 'Settings' }).click();

				await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
				await expectNoViolations(page);
			});
		});
	});
}
