import { expect, test, type Locator, type Page } from '@playwright/test';
import { fakeSyncService } from './fake-sync.ts';
import { pages } from './pages.ts';
import {
	importLimits,
	importMisses,
	importRecords,
	makeCardsDue,
	reachEnglishCards,
	scheduledBrot,
	scheduledSein,
	SEED_TIME,
	useUpAllowance
} from './seed.ts';
import { stubSpeech } from './speech.ts';

const WIDTHS = [375, 768, 1280];

test.describe('the page column', () => {
	test.use({ viewport: { width: 1280, height: 800 } });

	for (const [path, , loaded] of pages) {
		test(`${path} is a centred column at most 40rem wide`, async ({ page }) => {
			await page.goto(path);
			await expect(loaded(page)).toBeVisible();

			const box = await page.locator('main').boundingBox();
			const viewport = await page.evaluate(() => document.documentElement.clientWidth);

			expect(box).not.toBeNull();
			expect(box!.width).toBeLessThanOrEqual(640);
			expect(Math.abs(box!.x - (viewport - box!.x - box!.width))).toBeLessThanOrEqual(1);
		});
	}
});

for (const width of WIDTHS) {
	test.describe(`at ${width}px`, () => {
		test.use({ viewport: { width, height: 800 } });

		for (const [path, , loaded] of pages) {
			test(`${path} does not scroll sideways`, async ({ page }) => {
				await page.goto(path);
				await expect(loaded(page)).toBeVisible();

				const overflow = await page.evaluate(
					() => document.documentElement.scrollWidth - document.documentElement.clientWidth
				);

				expect(overflow).toBeLessThanOrEqual(0);
			});
		}
	});
}

/** The "Back to home" link that follows the finished-session summary, not the one at the top. */
const finishedHomeLink = (page: Page) =>
	page.getByTestId('reviewed').locator('xpath=following::a[normalize-space()="Back to home"]');

async function finishFoodSession(page: Page) {
	await page.goto('/flashcards/a1-food/study');
	for (let i = 0; i < 6; i++) {
		await page.getByRole('button', { name: 'Reveal' }).click();
		await page.getByRole('button', { name: 'Easy' }).click();
	}
	await expect(page.getByTestId('reviewed')).toHaveText('6 reviewed');
}

const TAP_TARGET = 44;

async function expectTapTarget(target: Locator) {
	await expect(target).toBeVisible();
	const box = await target.boundingBox();

	expect(box?.height ?? 0).toBeGreaterThanOrEqual(TAP_TARGET);
}

async function expectReadableInput(input: Locator) {
	const size = await input.evaluate((element) => parseFloat(getComputedStyle(element).fontSize));

	expect(size).toBeGreaterThanOrEqual(16);
}

test.describe('controls at 375px', () => {
	test.use({ viewport: { width: 375, height: 800 } });

	test('the study screen', async ({ page }) => {
		await page.goto('/flashcards/a1-food/study');
		await expectTapTarget(page.getByRole('button', { name: 'Reveal' }));
		await expectTapTarget(page.getByRole('button', { name: 'Suspend' }));

		await page.getByRole('button', { name: 'Reveal' }).click();
		for (const name of ['Again', 'Hard', 'Good', 'Easy']) {
			await expectTapTarget(page.getByRole('button', { name }));
		}
		await expectTapTarget(page.getByRole('button', { name: 'I know this' }));
		for (let i = 0; i < 2; i++) {
			await page.getByRole('button', { name: 'Easy' }).click();
			await page.getByRole('button', { name: 'Reveal' }).click();
		}
		await page.getByRole('button', { name: 'Easy' }).click();

		const typed = page
			.locator('label')
			.filter({ has: page.getByRole('checkbox', { name: 'Typed' }) });
		await expectTapTarget(typed);
		await typed.getByRole('checkbox').check();
		const answer = page.getByLabel('Answer');
		await expectTapTarget(answer);
		await expectReadableInput(answer);
		await expectTapTarget(page.getByRole('button', { name: 'Check' }));
		await answer.fill('Brot');
		await page.getByRole('button', { name: 'Check' }).click();
		await expectTapTarget(page.getByRole('button', { name: 'Next' }));
	});

	test('a grammar session', async ({ page }) => {
		await page.goto('/grammar/e2e-sein/practice');
		const answer = page.getByLabel('Answer');
		await expectTapTarget(answer);
		await expectReadableInput(answer);
		await expectTapTarget(page.getByRole('button', { name: 'Check' }));
		await answer.fill('bin');
		await page.getByRole('button', { name: 'Check' }).click();
		await expectTapTarget(page.getByRole('button', { name: 'Next' }));
		await page.getByRole('button', { name: 'Next' }).click();

		const options = page.getByRole('group', { name: 'Options' }).getByRole('button');
		await expect(options).toHaveCount(4);
		for (let i = 0; i < 4; i++) await expectTapTarget(options.nth(i));
	});

	test('the gender drill', async ({ page }) => {
		await page.goto('/flashcards/a1-food/gender');
		const articles = page.getByRole('group', { name: 'Article' }).getByRole('button');
		await expect(articles).toHaveCount(3);
		for (let i = 0; i < 3; i++) await expectTapTarget(articles.nth(i));
		await articles.first().click();
		await expectTapTarget(page.getByRole('button', { name: 'Next' }));
	});

	test('settings', async ({ page }) => {
		await page.goto('/settings');
		for (const level of ['A1', 'A2', 'B1', 'B2']) {
			await expectTapTarget(
				page.locator('label').filter({ has: page.getByRole('radio', { name: level }) })
			);
		}
		for (const [legend, values] of [
			['New cards a day', ['0', '5', '10', '20', '30']],
			['New grammar points a day', ['0', '3', '5', '10']]
		] as const) {
			const group = page.getByRole('group', { name: legend });
			for (const value of values) {
				await expectTapTarget(
					group
						.locator('label')
						.filter({ has: page.getByRole('radio', { name: value, exact: true }) })
				);
			}
		}
		await expectTapTarget(page.getByRole('button', { name: 'Export progress' }));
		await expectTapTarget(
			page.locator('label').filter({ has: page.getByLabel('Import progress') })
		);
	});

	test('Unsuspend on the deck page', async ({ page }) => {
		await page.goto('/flashcards/a1-food/study');
		await page.getByRole('button', { name: 'Suspend' }).click();
		await expect(page.getByTestId('front')).toHaveText('die Milch');
		await page.goto('/flashcards/a1-food');

		await expectTapTarget(page.getByRole('button', { name: 'Unsuspend' }));
	});

	test.describe('with the allowance used up', () => {
		test.use({ timezoneId: 'UTC' });

		test('the study more button', async ({ page }) => {
			await useUpAllowance(page, { kind: 'card', count: 10 });
			await page.goto('/flashcards/a1-food/study');

			await expectTapTarget(page.getByRole('button', { name: 'Study more (up to 10)' }));
		});
	});
});

test('the stored level is bold and underlined in the home list', async ({ page }) => {
	await page.goto('/settings');
	await page.getByRole('group', { name: 'Level' }).getByRole('radio', { name: 'A2' }).check();
	await expect(page.getByText('Level saved')).toBeVisible();
	await page.goto('/');
	await expect(page.getByTestId('dashboard')).toBeVisible();

	const current = page.locator('.levels button', { hasText: 'A2' });
	const other = page.locator('.levels button', { hasText: 'A1' });
	await expect(current).toHaveCSS('font-weight', '700');
	await expect(current).toHaveCSS('text-decoration-line', 'underline');
	await expect(current).toHaveCSS('border-top-width', '3px');
	await expect(other).toHaveCSS('font-weight', '400');
	await expect(other).toHaveCSS('text-decoration-line', 'none');
	await expect(other).toHaveCSS('border-top-width', '1px');
	// Outlined, not filled: on home, filled means waiting to study.
	await expect(current).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
	await expect(other).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
});

test.describe('home links at 375px', () => {
	test.use({ viewport: { width: 375, height: 800 } });

	test('the level buttons on home', async ({ page }) => {
		await page.goto('/');

		for (const level of ['A1', 'A2', 'B1', 'B2']) {
			await expectTapTarget(page.getByRole('button', { name: level }));
		}
	});

	test('the home page with a level chosen', async ({ page }) => {
		await page.goto('/settings');
		await page.getByRole('radio', { name: 'A1' }).check();
		await expect(page.getByText('Level saved')).toBeVisible();
		await page.goto('/');
		await expect(page.getByTestId('flashcards-progress')).toBeVisible();

		for (const name of [
			/^Flashcards$/,
			/^Grammar$/,
			/^Search$/,
			/^Settings$/,
			/^Study \d+ cards? in Food$/,
			/^Practise \d+ points?$/
		]) {
			await expectTapTarget(page.getByRole('link', { name }));
		}
	});

	test('the deck and point lists and their pages', async ({ page }) => {
		await page.goto('/settings');
		await page.getByRole('radio', { name: 'A1' }).check();
		await expect(page.getByText('Level saved')).toBeVisible();

		await page.goto('/flashcards');
		await expectTapTarget(page.getByRole('link', { name: 'food' }));

		await page.goto('/grammar');
		await expectTapTarget(page.getByRole('link', { name: 'Practise due and new points' }));
		const points = page.getByRole('listitem').getByRole('link');
		await expect(points).toHaveCount(2);
		for (let i = 0; i < 2; i++) await expectTapTarget(points.nth(i));

		await page.goto('/flashcards/a1-food');
		await expectTapTarget(page.getByRole('link', { name: 'Study' }));
		await expectTapTarget(page.getByRole('link', { name: 'Gender drill' }));

		await page.goto('/grammar/e2e-haben');
		await expectTapTarget(page.getByRole('link', { name: 'Practise this point' }));
	});

	test('the letter buttons under an answer box', async ({ page }) => {
		await page.goto('/grammar/e2e-sein/practice');

		const letters = page.getByRole('group', { name: 'German letters' }).getByRole('button');
		await expect(letters).toHaveCount(4);
		for (let i = 0; i < 4; i++) await expectTapTarget(letters.nth(i));
	});

	test('Back to home on a flashcards page', async ({ page }) => {
		await page.goto('/flashcards/a1-food');

		await expectTapTarget(page.getByRole('link', { name: 'Back to home' }));
	});

	test('Back to home on a grammar page', async ({ page }) => {
		await page.goto('/grammar/e2e-haben');

		await expectTapTarget(page.getByRole('link', { name: 'Back to home' }));
	});

	test('Back to home on the settings page', async ({ page }) => {
		await page.goto('/settings');

		await expectTapTarget(page.getByRole('link', { name: 'Back to home' }));
	});

	test('Back to home on the finished screen', async ({ page }) => {
		await finishFoodSession(page);

		await expectTapTarget(finishedHomeLink(page));
	});
});

test('a focused button has a solid outline of at least 2px, offset from the edge', async ({
	page
}) => {
	await page.goto('/flashcards/a1-food/study');
	await expect(page.getByRole('button', { name: 'Reveal' })).toBeFocused();
	await page.keyboard.press('Tab');
	const suspend = page.getByRole('button', { name: 'Suspend' });
	await expect(suspend).toBeFocused();

	const outline = await suspend.evaluate((element) => {
		const style = getComputedStyle(element);
		return {
			width: parseFloat(style.outlineWidth),
			style: style.outlineStyle,
			offset: parseFloat(style.outlineOffset)
		};
	});

	expect(outline.style).toBe('solid');
	expect(outline.width).toBeGreaterThanOrEqual(2);
	expect(outline.offset).toBeGreaterThan(0);
});

test.describe('prompts and button groups', () => {
	test('the prompts are large', async ({ page }) => {
		const sizeOf = (target: Locator) =>
			target.evaluate((element) => parseFloat(getComputedStyle(element).fontSize));

		await page.goto('/flashcards/a1-food/study');
		expect(await sizeOf(page.getByTestId('front'))).toBeGreaterThanOrEqual(24);

		await page.goto('/grammar/e2e-sein/practice');
		expect(await sizeOf(page.getByTestId('sentence'))).toBeGreaterThanOrEqual(24);

		await page.goto('/flashcards/a1-food/gender');
		expect(await sizeOf(page.getByTestId('lemma'))).toBeGreaterThanOrEqual(24);
	});

	test.describe('at 320px', () => {
		test.use({ viewport: { width: 320, height: 800 } });

		test('a revealed card with its example and plural does not scroll sideways', async ({
			page
		}) => {
			await page.goto('/flashcards/a1-food/study');
			await page.getByRole('button', { name: 'Reveal' }).click();
			await expect(page.getByTestId('plural')).toBeVisible();

			const overflow = await page.evaluate(
				() => document.documentElement.scrollWidth - document.documentElement.clientWidth
			);

			expect(overflow).toBeLessThanOrEqual(0);
		});

		test('the grade buttons and the choice options stay inside the viewport', async ({ page }) => {
			await page.goto('/flashcards/a1-food/study');
			await page.getByRole('button', { name: 'Reveal' }).click();
			const grades = page.getByRole('group', { name: 'Grade' }).getByRole('button');
			await expect(grades).toHaveCount(4);
			await expectInsideViewport(page, grades);

			await page.goto('/grammar/e2e-sein/practice');
			await page.getByLabel('Answer').fill('bin');
			await page.getByRole('button', { name: 'Check' }).click();
			await page.getByRole('button', { name: 'Next' }).click();
			const options = page.getByRole('group', { name: 'Options' }).getByRole('button');
			await expect(options).toHaveCount(4);
			await expectInsideViewport(page, options);
		});
	});

	test('at 375px the grade buttons form two rows of two', async ({ page }) => {
		await page.setViewportSize({ width: 375, height: 800 });
		await page.goto('/flashcards/a1-food/study');
		await page.getByRole('button', { name: 'Reveal' }).click();
		const grades = page.getByRole('group', { name: 'Grade' }).getByRole('button');
		await expect(grades).toHaveCount(4);
		const tops = await grades.evaluateAll((buttons) =>
			buttons.map((button) => Math.round(button.getBoundingClientRect().top))
		);

		expect(tops).toEqual([tops[0], tops[0], tops[2], tops[2]]);
		expect(tops[2]).toBeGreaterThan(tops[0]!);
	});

	// The narrowest width of each grid. A button box stays put when its text spills out of it.
	for (const width of [320, 480]) {
		test(`at ${width}px the grade text stays inside its button`, async ({ page }) => {
			await page.setViewportSize({ width, height: 800 });
			await page.goto('/flashcards/a1-food/study');
			await page.getByRole('button', { name: 'Reveal' }).click();
			const grades = page.getByRole('group', { name: 'Grade' }).getByRole('button');
			await expect(grades).toHaveCount(4);
			const spills = await grades.evaluateAll((buttons) =>
				buttons.map((button) => button.scrollWidth - button.clientWidth)
			);

			expect(Math.max(...spills)).toBeLessThanOrEqual(0);
		});
	}

	test('at 1280px the four grade buttons share one row', async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto('/flashcards/a1-food/study');
		await page.getByRole('button', { name: 'Reveal' }).click();
		const grades = page.getByRole('group', { name: 'Grade' }).getByRole('button');
		const tops = await grades.evaluateAll((buttons) =>
			buttons.map((button) => Math.round(button.getBoundingClientRect().top))
		);

		expect(new Set(tops).size).toBe(1);
	});
});

test.describe('the verb form boxes at 320px', () => {
	test.use({ viewport: { width: 320, height: 800 } });

	test('are tap targets and stay inside the viewport', async ({ page }) => {
		await page.goto('/flashcards/b1-verbs/study');
		for (let card = 0; card < 2; card++) {
			await page.getByRole('button', { name: 'Reveal' }).click();
			await page.getByRole('button', { name: 'Easy' }).click();
		}
		await page.getByRole('checkbox', { name: 'Typed' }).check();

		const boxes = page.getByRole('textbox');
		await expect(boxes).toHaveCount(3);
		const letters = page.getByRole('group', { name: 'German letters' }).getByRole('button');
		const targets = [
			...(await boxes.all()),
			...(await letters.all()),
			page.getByRole('button', { name: 'Check' }),
			page.getByRole('button', { name: 'Suspend' })
		];
		for (const target of targets) await expectTapTarget(target);
		for (const box of await boxes.all()) await expectReadableInput(box);
		await expectInsideViewport(page, boxes);
		await expectInsideViewport(page, page.getByRole('button'));
	});
});

test.describe('weak spots at 320px', () => {
	test.use({ viewport: { width: 320, height: 800 }, timezoneId: 'UTC' });

	test('the home link, the list links and the button are tap targets inside the viewport', async ({
		page
	}) => {
		const keys = ['card:e2e-brot:de-en', 'point:e2e-haben'];
		await importMisses(page, [...keys, ...keys]);
		await page.goto('/');
		const home = page.getByRole('link', { name: '2 weak spots' });
		await expectTapTarget(home);
		await home.click();

		await expectTapTarget(page.getByRole('link', { name: 'haben in the present tense' }));
		const word = page.getByRole('link', { name: 'das Brot → bread' });
		await expectTapTarget(word);
		// A flex box would drop the spaces between the two words and the arrow.
		await expect(word.locator('span[lang]').first().locator('..')).not.toHaveCSS('display', 'flex');
		await expectTapTarget(page.getByRole('button', { name: 'Practise these' }));
		await expectInsideViewport(page, page.locator('main a, main button, main li'));
		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - document.documentElement.clientWidth
		);
		expect(overflow).toBeLessThanOrEqual(0);
	});
});

test.describe('study more on home at 320px', () => {
	test.use({ viewport: { width: 320, height: 800 } });

	test('is a tap target, not filled, inside the viewport', async ({ page }) => {
		await importLimits(page, { cards: 0, points: 0 });
		await page.goto('/');
		const more = page.getByRole('button', { name: /^Study more/ });

		await expectTapTarget(more);
		// Outlined, not filled: on home, filled means waiting to study.
		await expect(more).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
		await expectInsideViewport(page, more);
		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - document.documentElement.clientWidth
		);
		expect(overflow).toBeLessThanOrEqual(0);
	});
});

test.describe('search results at 320px', () => {
	test.use({ viewport: { width: 320, height: 800 } });

	const overflow = (page: Page) =>
		page.evaluate(
			() => document.documentElement.scrollWidth - document.documentElement.clientWidth
		);

	test('a word open and a definition fit, with controls big enough to tap', async ({ page }) => {
		await stubSpeech(page);
		await page.goto('/search');
		const box = page.getByRole('searchbox', { name: 'Search' });
		await box.fill('brot');
		const summary = page.locator('summary').first();
		await summary.click();

		for (const control of [
			box,
			summary,
			page.getByRole('button', { name: 'Hear word' }),
			page.getByRole('button', { name: 'Hear example' })
		]) {
			await expectTapTarget(control);
		}
		expect(await overflow(page)).toBeLessThanOrEqual(0);

		await box.fill('bin');
		await expect(page.getByTestId('glossary-match')).toBeVisible();
		await expectTapTarget(box);
		expect(await overflow(page)).toBeLessThanOrEqual(0);
	});

	test('a closed result is marked by its triangle alone', async ({ page }) => {
		await page.goto('/search');
		await page.getByRole('searchbox', { name: 'Search' }).fill('brot');

		await expect(page.locator('summary')).toHaveCSS('list-style-type', 'disclosure-closed');
		await expect(page.getByRole('listitem')).toHaveCSS('list-style-type', 'none');
	});
});

test.describe('the forecast at 320px', () => {
	test.use({ viewport: { width: 320, height: 800 }, timezoneId: 'UTC' });

	test('the table fits', async ({ page }) => {
		await page.clock.setFixedTime(new Date(SEED_TIME));
		await importRecords(page, [scheduledBrot(1, '2026-06-02T18:00:00.000Z')]);
		await page.goto('/');
		const table = page.getByRole('table', { name: 'Coming up in the next 7 days' });
		await expect(table).toBeVisible();

		await expectInsideViewport(page, table.locator('th, td'));
		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - document.documentElement.clientWidth
		);
		expect(overflow).toBeLessThanOrEqual(0);
	});
});

async function expectInsideViewport(page: Page, targets: Locator) {
	const width = await page.evaluate(() => document.documentElement.clientWidth);
	const edges = await targets.evaluateAll((elements) =>
		elements.map((element) => {
			const box = element.getBoundingClientRect();
			return { left: box.left, right: box.right };
		})
	);

	for (const edge of edges) {
		expect(edge.left).toBeGreaterThanOrEqual(0);
		expect(edge.right).toBeLessThanOrEqual(width);
	}
}

test.describe('secondary buttons, feedback and the session summary', () => {
	const styleOf = (target: Locator, property: string) =>
		target.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);
	/** The computed colour of a colour token in `app.css`, such as `--muted`. */
	const tokenColour = (page: Page, token: string) =>
		page.evaluate((name) => {
			const probe = document.createElement('span');
			probe.style.color = `var(${name})`;
			document.body.append(probe);
			const colour = getComputedStyle(probe).color;
			probe.remove();
			return colour;
		}, token);

	test('each grade has its own colour', async ({ page }) => {
		await page.goto('/flashcards/a1-food/study');
		await page.getByRole('button', { name: 'Reveal' }).click();
		for (const [name, token] of [
			['Again', '--error'],
			['Hard', '--warning'],
			['Good', '--accent'],
			['Easy', '--success']
		] as const) {
			const background = await styleOf(page.getByRole('button', { name }), 'background-color');
			expect(background, name).toBe(await tokenColour(page, token));
		}
	});

	test('Suspend is styled apart from the primary buttons', async ({ page }) => {
		await page.goto('/flashcards/a1-food/study');
		const primary = await styleOf(page.getByRole('button', { name: 'Reveal' }), 'background-color');
		const secondary = await styleOf(
			page.getByRole('button', { name: 'Suspend' }),
			'background-color'
		);

		expect(secondary).not.toBe(primary);
	});

	test('feedback has a coloured edge', async ({ page }) => {
		await page.goto('/flashcards/a1-food/gender');
		await page.getByRole('button', { name: 'das', exact: true }).click();

		const width = await styleOf(page.getByTestId('feedback'), 'border-left-width');
		expect(parseFloat(width)).toBeGreaterThanOrEqual(3);
	});

	const edge = (page: Page) => styleOf(page.getByTestId('feedback'), 'border-left-color');
	const tint = (page: Page) => styleOf(page.getByTestId('feedback'), 'background-color');

	test('a gap’s feedback edge is green when right and red when wrong', async ({ page }) => {
		await page.goto('/grammar/e2e-sein/practice');
		await page.getByLabel('Answer').fill('bin');
		await page.getByRole('button', { name: 'Check' }).click();
		await expect(page.getByTestId('feedback')).toHaveText('Correct');
		expect(await edge(page)).toBe(await tokenColour(page, '--success'));
		const right = await tint(page);
		expect(right).toBe(await tokenColour(page, '--success-bg'));

		await page.getByRole('button', { name: 'Next' }).click();
		await page.getByRole('button', { name: 'seid' }).click();

		await expect(page.getByTestId('feedback')).toContainText('Wrong.');
		expect(await edge(page)).toBe(await tokenColour(page, '--error'));
		expect(await tint(page)).toBe(await tokenColour(page, '--error-bg'));
		expect(await tint(page)).not.toBe(right);
	});

	test('the gender drill’s feedback edge is green when right and red when wrong', async ({
		page
	}) => {
		await page.goto('/flashcards/a1-food/gender');
		await page.getByRole('button', { name: 'das', exact: true }).click();
		await expect(page.getByTestId('feedback')).toHaveText('Correct');
		expect(await edge(page)).toBe(await tokenColour(page, '--success'));
		const right = await tint(page);
		expect(right).toBe(await tokenColour(page, '--success-bg'));

		await page.getByRole('button', { name: 'Next' }).click();
		await page.getByRole('button', { name: 'der', exact: true }).click();

		await expect(page.getByTestId('feedback')).toContainText('Wrong.');
		expect(await edge(page)).toBe(await tokenColour(page, '--error'));
		expect(await tint(page)).toBe(await tokenColour(page, '--error-bg'));
		expect(await tint(page)).not.toBe(right);
	});

	test('an answer accepted with a note is amber', async ({ page }) => {
		await reachEnglishCards(page);
		await page.getByRole('checkbox', { name: 'Typed' }).check();
		await page.getByLabel('Answer').fill('brot');
		await page.getByRole('button', { name: 'Check' }).click();

		await expect(page.getByTestId('feedback')).toContainText('Correct, written with');
		expect(await edge(page)).toBe(await tokenColour(page, '--warning'));
		expect(await tint(page)).toBe(await tokenColour(page, '--warning-bg'));
	});

	test('a near miss is amber and another word is red', async ({ page }) => {
		await reachEnglishCards(page);
		await page.getByRole('checkbox', { name: 'Typed' }).check();
		await page.getByLabel('Answer').fill('Brod');
		await page.getByRole('button', { name: 'Check' }).click();

		await expect(page.getByTestId('feedback')).toContainText('Brod');
		expect(await edge(page)).toBe(await tokenColour(page, '--warning'));
		expect(await tint(page)).toBe(await tokenColour(page, '--warning-bg'));

		await page.getByRole('button', { name: 'Next' }).click();
		await page.getByRole('checkbox', { name: 'Typed' }).check();
		await page.getByLabel('Answer').fill('Käse');
		await page.getByRole('button', { name: 'Check' }).click();

		await expect(page.getByTestId('feedback')).toContainText('Käse');
		expect(await edge(page)).toBe(await tokenColour(page, '--error'));
		expect(await tint(page)).toBe(await tokenColour(page, '--error-bg'));
	});

	test('an explanation is a panel with generous line spacing', async ({ page }) => {
		await page.goto('/grammar/e2e-haben');
		const block = page.getByTestId('explanation');
		await expect(block).toBeVisible();

		const width = await styleOf(block, 'border-top-width');
		const lineHeight = parseFloat(await styleOf(block.locator('p').first(), 'line-height'));
		const fontSize = parseFloat(await styleOf(block.locator('p').first(), 'font-size'));
		expect(parseFloat(width)).toBeGreaterThanOrEqual(1);
		expect(lineHeight / fontSize).toBeGreaterThanOrEqual(1.6);
	});

	test('on the home page the progress lines share one panel and the links sit outside it', async ({
		page
	}) => {
		await page.goto('/settings');
		await page.getByRole('radio', { name: 'A1' }).check();
		await expect(page.getByText('Level saved')).toBeVisible();
		await page.goto('/');
		const panel = page.getByTestId('flashcards-progress').locator('..');
		await expect(panel).toBeVisible();

		expect(parseFloat(await styleOf(panel, 'border-top-width'))).toBeGreaterThanOrEqual(1);
		await expect(panel.getByTestId('grammar-progress')).toBeVisible();
		await expect(panel.getByTestId('streak')).toHaveCount(0);
		await expect(panel.getByRole('link')).toHaveCount(0);
		await expect(page.getByTestId('streak')).toHaveCSS('color', await tokenColour(page, '--muted'));
	});

	test('on the home page a flashcards line with cards to study is highlighted', async ({
		page
	}) => {
		await page.goto('/settings');
		await page.getByRole('radio', { name: 'A1' }).check();
		await expect(page.getByText('Level saved')).toBeVisible();
		await page.goto('/');
		const cards = page.getByTestId('flashcards-progress');
		await expect(cards).toBeVisible();

		await expect(cards).toHaveCSS('border-left-color', await tokenColour(page, '--accent'));
		await expect(cards).toHaveCSS('border-left-width', '4px');
		await expect(cards).toHaveCSS('font-weight', '700');
	});

	test('on the home page the pending study links are filled', async ({ page }) => {
		await page.goto('/settings');
		await page.getByRole('radio', { name: 'A1' }).check();
		await expect(page.getByText('Level saved')).toBeVisible();
		await page.goto('/');
		const study = page.getByRole('link', { name: 'Study 6 cards' });
		await expect(study).toBeVisible();

		const accent = await tokenColour(page, '--accent');
		await expect(study).toHaveCSS('background-color', accent);
		await expect(page.getByRole('link', { name: 'Practise 2 points' })).toHaveCSS(
			'background-color',
			accent
		);
		await expect(page.getByRole('link', { name: 'Settings' })).not.toHaveCSS(
			'background-color',
			accent
		);
	});

	test('on the home page a pending review link is filled', async ({ page }) => {
		await makeCardsDue(page);
		await page.goto('/');
		const review = page.getByRole('link', { name: 'Review 4 due' });
		await expect(review).toBeVisible();

		await expect(review).toHaveCSS('background-color', await tokenColour(page, '--accent'));
	});

	test('on the home page without a level the streak is muted and there is no panel', async ({
		page
	}) => {
		await page.goto('/');
		const streak = page.getByTestId('streak');
		await expect(streak).toBeVisible();

		await expect(page.locator('.progress')).toHaveCount(0);
		await expect(streak).toHaveCSS('color', await tokenColour(page, '--muted'));
	});

	test('on the home page the forecast has a panel of its own', async ({ page }) => {
		await page.goto('/');
		const panel = page.getByText('Nothing more due in the next 7 days').locator('..');
		await expect(panel).toBeVisible();

		expect(parseFloat(await styleOf(panel, 'border-top-width'))).toBeGreaterThanOrEqual(1);
		await expect(panel.getByRole('link')).toHaveCount(0);
	});

	test.describe('the forecast table', () => {
		test.use({ timezoneId: 'UTC' });

		// One day with a review, Tue 2 Jun, and six with none.
		test.beforeEach(async ({ page }) => {
			await page.clock.setFixedTime(new Date(SEED_TIME));
			await importRecords(page, [scheduledBrot(1, '2026-06-02T18:00:00.000Z')]);
			await page.goto('/');
			await expect(page.getByRole('table')).toBeVisible();
		});

		test('the heading stands apart from the rows', async ({ page }) => {
			const caption = page.locator('.forecast caption');

			expect(Number(await styleOf(caption, 'font-weight'))).toBeGreaterThanOrEqual(600);
			expect(parseFloat(await styleOf(caption, 'border-bottom-width'))).toBeGreaterThanOrEqual(2);
		});

		test('a line and some space keep the rows apart', async ({ page }) => {
			const row = page.getByRole('row').nth(1);

			await expect(row).toHaveCSS('border-top-width', '1px');
			for (const cell of [row.getByRole('rowheader'), row.getByRole('cell')]) {
				expect(parseFloat(await styleOf(cell, 'padding-top'))).toBeGreaterThanOrEqual(4);
			}
		});

		test('a day with nothing due is muted', async ({ page }) => {
			const muted = await tokenColour(page, '--muted');

			await expect(page.getByRole('row', { name: /Wed 3 Jun/ })).toHaveCSS('color', muted);
			await expect(page.getByRole('row', { name: /Tue 2 Jun/ })).not.toHaveCSS('color', muted);
		});
	});

	test.describe('status messages', () => {
		test.use({ timezoneId: 'UTC' });

		test('Nothing to study is muted, unlike the progress line', async ({ page }) => {
			await useUpAllowance(page, { kind: 'card', count: 10 });
			await page.goto('/');
			await expect(page.getByTestId('dashboard')).toBeVisible();

			const muted = await tokenColour(page, '--muted');
			expect(await styleOf(page.getByText('Nothing to study'), 'color')).toBe(muted);
			expect(await styleOf(page.getByTestId('flashcards-progress'), 'color')).not.toBe(muted);
		});

		test('a grammar line with points to study is highlighted', async ({ page }) => {
			await useUpAllowance(page, { kind: 'card', count: 10 });
			await page.goto('/');
			const grammar = page.getByTestId('grammar-progress');
			await expect(grammar).toBeVisible();

			const accent = await tokenColour(page, '--accent');
			expect(parseFloat(await styleOf(grammar, 'border-left-width'))).toBeGreaterThanOrEqual(3);
			await expect(grammar).toHaveCSS('border-left-color', accent);
			expect(Number(await styleOf(grammar, 'font-weight'))).toBeGreaterThanOrEqual(600);
			const cards = page.getByTestId('flashcards-progress');
			await expect(cards).toHaveCSS('border-left-width', '0px');
			await expect(cards).toHaveCSS('font-weight', '400');
		});

		test('the empty study screen and the settings confirmations are muted status messages', async ({
			page
		}) => {
			await useUpAllowance(page, { kind: 'card', count: 10 });
			const muted = await tokenColour(page, '--muted');
			await expect(page.getByText('Progress imported')).toHaveCSS('color', muted);

			await page.goto('/flashcards/a1-food/study');
			await expect(page.getByText('Nothing to study')).toHaveCSS('color', muted);
		});
	});

	test('status messages have a left edge, including Level saved and the no-level home', async ({
		page
	}) => {
		const edge = (target: Locator) => styleOf(target, 'border-left-width');
		await page.goto('/');
		await expect(page.getByTestId('streak')).toBeVisible();
		expect(
			parseFloat(
				await edge(
					page.getByText(
						'Pick your level above to start. You then get German flashcards and grammar practice to do each day.'
					)
				)
			)
		).toBeGreaterThan(0);

		await page.goto('/settings');
		await page.getByRole('group', { name: 'Level' }).getByRole('radio', { name: 'A1' }).check();
		const saved = page.getByText('Level saved');
		await expect(saved).toBeVisible();
		expect(parseFloat(await edge(saved))).toBeGreaterThan(0);
	});

	test('the finished session is a panel', async ({ page }) => {
		await page.goto('/flashcards/a1-food/study');
		for (let i = 0; i < 6; i++) {
			await page.getByRole('button', { name: 'Reveal' }).click();
			await page.getByRole('button', { name: 'Easy' }).click();
		}
		await expect(page.getByTestId('reviewed')).toHaveText('6 reviewed');

		const width = await styleOf(page.getByTestId('reviewed').locator('..'), 'border-top-width');
		expect(parseFloat(width)).toBeGreaterThanOrEqual(1);
	});
});

test.describe('every control at 320px', () => {
	test.use({ viewport: { width: 320, height: 800 } });

	for (const [path, , loaded] of pages) {
		test(`${path} keeps its controls inside the viewport`, async ({ page }) => {
			await page.goto(path);
			await expect(loaded(page)).toBeVisible();

			await expectInsideViewport(page, page.locator('main a, main button, main input, main label'));
		});
	}
});

test.describe('syncing on Settings at 320px', () => {
	test.use({ viewport: { width: 320, height: 800 } });

	const overflow = (page: Page) =>
		page.evaluate(
			() => document.documentElement.scrollWidth - document.documentElement.clientWidth
		);

	test('has large tap targets and stays inside the viewport, off and on', async ({ page }) => {
		await fakeSyncService(page);
		await page.goto('/settings');
		const button = (name: string) => page.getByRole('button', { name });
		const code = page.getByLabel('Sync code from another device');
		for (const control of [button('Start syncing'), code, button('Join')])
			await expectTapTarget(control);
		await expectReadableInput(code);

		await button('Start syncing').click();
		await expectTapTarget(button('Sync now'));
		await expectTapTarget(button('Stop syncing'));
		await expectInsideViewport(
			page,
			page
				.getByTestId('sync-code')
				.or(page.getByText('Syncing is on'))
				.or(page.locator('main button'))
		);
		expect(await overflow(page)).toBeLessThanOrEqual(0);
	});
});

test.describe('a word-order exercise at 320px', () => {
	test.use({ viewport: { width: 320, height: 800 } });

	test('has large tap targets and a large prompt, and stays inside the viewport', async ({
		page
	}) => {
		await page.goto('/grammar/e2e-order/practice');
		const words = page.getByRole('group', { name: 'Words' }).getByRole('button');
		await expect(words).toHaveCount(4);
		for (let i = 0; i < 4; i++) await expectTapTarget(words.nth(i));
		expect(
			await page
				.getByTestId('order-prompt')
				.evaluate((element) => parseFloat(getComputedStyle(element).fontSize))
		).toBeGreaterThanOrEqual(24);

		for (let i = 0; i < 4; i++) await words.first().click();
		const built = page.getByRole('group', { name: 'Your sentence' }).getByRole('button');
		await expect(built).toHaveCount(4);
		for (let i = 0; i < 4; i++) await expectTapTarget(built.nth(i));
		await expectInsideViewport(page, page.locator('main button'));
	});
});

test.describe('the finished screen at 320px', () => {
	test.use({ viewport: { width: 320, height: 800 } });

	test('keeps its link inside the viewport and does not scroll sideways', async ({ page }) => {
		await finishFoodSession(page);

		await expectInsideViewport(page, finishedHomeLink(page));
		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - document.documentElement.clientWidth
		);
		expect(overflow).toBeLessThanOrEqual(0);
	});
});

test.describe('colour scheme', () => {
	const luminanceOfBody = (page: Page) =>
		page.evaluate(() => {
			const [red, green, blue] = getComputedStyle(document.body)
				.backgroundColor.match(/\d+(\.\d+)?/g)!
				.slice(0, 3)
				.map(Number) as [number, number, number];
			return (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255;
		});

	test.describe('dark', () => {
		test.use({ colorScheme: 'dark' });

		test('the page background is dark', async ({ page }) => {
			await page.goto('/');

			expect(await luminanceOfBody(page)).toBeLessThan(0.5);
		});
	});

	test.describe('light', () => {
		test.use({ colorScheme: 'light' });

		test('the page background is light', async ({ page }) => {
			await page.goto('/');

			expect(await luminanceOfBody(page)).toBeGreaterThan(0.5);
		});
	});
});

test.describe('wrong typed answers', () => {
	async function wrongTypedGap(page: Page, answer: string) {
		await page.goto('/grammar/e2e-sein/practice');
		await page.getByLabel('Answer').fill(answer);
		await page.getByRole('button', { name: 'Check' }).click();
		await expect(page.getByTestId('feedback')).toContainText('Wrong.');
	}

	for (const colorScheme of ['light', 'dark'] as const) {
		test.describe(`${colorScheme} scheme`, () => {
			test.use({ colorScheme });

			test('a missed character is red with a wavy underline', async ({ page }) => {
				await wrongTypedGap(page, 'bist');

				const miss = page.getByTestId('typed').locator('.miss');
				const [red, green, blue] = (
					await miss.evaluate((element) => getComputedStyle(element).color)
				)
					.match(/\d+/g)!
					.map(Number) as [number, number, number];
				expect(red).toBeGreaterThan(green + 60);
				expect(red).toBeGreaterThan(blue + 60);
				expect(
					await miss.evaluate((element) => getComputedStyle(element).textDecorationStyle)
				).toBe('wavy');
			});
		});
	}

	test.describe('at 320px', () => {
		test.use({ viewport: { width: 320, height: 800 } });

		test('a long wrong answer does not scroll sideways', async ({ page }) => {
			await wrongTypedGap(page, 'x'.repeat(60));

			const overflow = await page.evaluate(
				() => document.documentElement.scrollWidth - document.documentElement.clientWidth
			);
			expect(overflow).toBeLessThanOrEqual(0);
		});
	});
});

test.describe('an open definition at 320px', () => {
	test.use({ viewport: { width: 320, height: 800 } });

	test('does not scroll sideways', async ({ page }) => {
		await page.goto('/flashcards/a1-food/study');
		await page.getByRole('button', { name: 'Reveal' }).click();
		await page.getByTestId('example-de').getByRole('button', { name: 'Brot' }).click();
		await expect(page.getByText('das Brot: bread')).toBeVisible();

		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - document.documentElement.clientWidth
		);

		expect(overflow).toBeLessThanOrEqual(0);
	});
});

test('adding the first word of a word-order sentence does not move the words', async ({ page }) => {
	await page.goto('/grammar/e2e-order/practice');
	const words = page.getByRole('group', { name: 'Words' });
	await expect(words.getByRole('button')).toHaveCount(4);
	const top = async () => (await words.boundingBox())!.y;
	const before = await top();

	await words.getByRole('button').first().click();
	await expect(words.getByRole('button')).toHaveCount(3);

	expect(await top()).toBe(before);
});

test.describe('speech controls at 320px', () => {
	test.use({ viewport: { width: 320, height: 800 } });

	test.beforeEach(async ({ page }) => {
		await stubSpeech(page);
	});

	async function expectUsable(page: Page, targets: Locator[]) {
		for (const target of targets) await expectTapTarget(target);
		await expectInsideViewport(page, page.locator('main button, main input, main label'));
		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - document.documentElement.clientWidth
		);
		expect(overflow).toBeLessThanOrEqual(0);
	}

	test('on a revealed card', async ({ page }) => {
		await page.goto('/flashcards/a1-food/study');
		await page.getByRole('button', { name: 'Reveal' }).click();

		await expectUsable(page, [
			page.getByRole('button', { name: 'Hear word' }),
			page.getByRole('button', { name: 'Hear example' })
		]);
	});

	test('in Listen mode', async ({ page }) => {
		await page.goto('/flashcards/a1-food/study');
		for (let i = 0; i < 3; i++) {
			await page.getByRole('button', { name: 'Reveal' }).click();
			await page.getByRole('button', { name: 'Easy' }).click();
		}
		const listen = page
			.locator('label')
			.filter({ has: page.getByRole('checkbox', { name: 'Listen' }) });
		await listen.click();

		await expectUsable(page, [listen, page.getByRole('button', { name: 'Hear word' })]);
	});

	test('after a gap', async ({ page }) => {
		await page.goto('/grammar/e2e-sein/practice');
		await page.getByLabel('Answer').fill('bin');
		await page.getByRole('button', { name: 'Check' }).click();

		await expectUsable(page, [page.getByRole('button', { name: 'Hear sentence' })]);
	});
});

test.describe('the deck list at 320px', () => {
	test.use({ viewport: { width: 320, height: 800 } });

	test('keeps a tile with a note inside the viewport', async ({ page }) => {
		await importRecords(page, [scheduledBrot(1, SEED_TIME)], { level: 'A1' });
		await page.goto('/flashcards');
		await expect(page.getByText('1 of 6 cards started')).toBeVisible();

		await expectInsideViewport(page, page.getByRole('link', { name: 'Food' }));
	});
});

test.describe('the grammar list at 320px', () => {
	test.use({ viewport: { width: 320, height: 800 } });

	test('keeps a tile with a note inside the viewport', async ({ page }) => {
		await importRecords(page, [scheduledSein(1)], { level: 'A1' });
		await page.goto('/grammar');
		await expect(page.getByText('Due', { exact: true })).toBeVisible();

		await expectInsideViewport(page, page.getByRole('link', { name: 'sein in the present tense' }));
	});
});
