import { expect, test, type Locator } from '@playwright/test';
import {
	breakStorage,
	importLimits,
	reviewLogCount,
	SEED_TIME,
	suspendAllButOne,
	useUpAllowance
} from './seed.ts';

// Every key press follows an `await expect(...).toBeFocused()`: saves are async, and a key sent
// before the controls swap lands on the body.

test('a flashcard session can be completed with the keyboard alone', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');
	const reveal = page.getByRole('button', { name: 'Reveal' });
	const good = page.getByRole('button', { name: 'Good' });

	for (let grades = 0; grades < 12; grades++) {
		await expect(reveal).toBeFocused();
		await expect(reveal).toHaveAccessibleDescription(
			(await page.getByTestId('front').textContent()) ?? ''
		);
		await page.keyboard.press('Enter');

		await expect(good).toBeFocused();
		await expect(good).toHaveAccessibleDescription(
			(await page.getByTestId('back').textContent()) ?? ''
		);
		await page.keyboard.press('Enter');
	}

	await expect(page.getByTestId('reviewed')).toHaveText('12 reviewed');
});

test('a grammar session can be completed with the keyboard alone', async ({ page }) => {
	await page.goto('/grammar/e2e-sein/practice');
	const input = page.getByLabel('Answer');
	const next = page.getByRole('button', { name: 'Next' });

	await expect(input).toBeFocused();
	await expect(input).toHaveAccessibleDescription('Ich ___ müde.');
	await page.keyboard.type('bin');
	await page.keyboard.press('Enter');
	await expect(next).toBeFocused();
	await page.keyboard.press('Enter');

	const options = page.getByRole('group', { name: 'Options' }).getByRole('button');
	await expect(options).toHaveText(['seid', 'bist', 'bin', 'ist']);
	await expect(page.getByRole('group', { name: 'Options' })).toHaveAccessibleDescription(
		'Du ___ mein Freund.'
	);
	// The words of the sentence come first: they can be looked up.
	const sentence = page.getByTestId('sentence');
	for (const word of ['Du', 'mein']) {
		await page.keyboard.press('Tab');
		await expect(sentence.getByRole('button', { name: word })).toBeFocused();
	}
	await page.keyboard.press('Tab');
	await expect(options.nth(0)).toBeFocused();
	for (const index of [1, 2, 3]) {
		await page.keyboard.press('Tab');
		await expect(options.nth(index)).toBeFocused();
	}
	// Back to the right answer, the second option.
	for (const index of [2, 1]) {
		await page.keyboard.press('Shift+Tab');
		await expect(options.nth(index)).toBeFocused();
	}
	await page.keyboard.press('Enter');

	await expect(page.getByTestId('feedback')).toHaveText('Correct');
	await expect(next).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(page.getByTestId('reviewed')).toHaveText('2 reviewed');
});

test('typed answers to English cards can be given with the keyboard alone', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');
	const reveal = page.getByRole('button', { name: 'Reveal' });
	for (let card = 0; card < 3; card++) {
		await expect(reveal).toBeFocused();
		await page.keyboard.press('Enter');
		await expect(page.getByRole('button', { name: 'Good' })).toBeFocused();
		await page.keyboard.press('Tab');
		await expect(page.getByRole('button', { name: 'Easy' })).toBeFocused();
		await page.keyboard.press('Enter');
	}
	await expect(page.getByTestId('front')).toHaveText('bread');

	await expect(reveal).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(page.getByRole('button', { name: 'Suspend' })).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(page.getByRole('checkbox', { name: 'Typed' })).toBeFocused();
	await page.keyboard.press('Space');

	const input = page.getByLabel('Answer');
	await expect(input).toBeFocused();
	await expect(input).toHaveAccessibleDescription('bread');
	await page.keyboard.type('Brot');
	await page.keyboard.press('Enter');
	await expect(page.getByTestId('feedback')).toHaveText('Correct');
	await expect(page.getByRole('button', { name: 'Next' })).toBeFocused();
	await page.keyboard.press('Enter');

	await expect(page.getByTestId('front')).toHaveText('milk');
	await expect(input).toBeFocused();
});

test('Suspend leaves focus on the next card', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');
	const reveal = page.getByRole('button', { name: 'Reveal' });
	await expect(reveal).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(page.getByRole('button', { name: 'Suspend' })).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(page.getByTestId('front')).toHaveText('die Milch');
	await expect(reveal).toBeFocused();
});

test('Suspend leaves focus in the answer box of the next card', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');
	const front = page.getByTestId('front');
	const reveal = page.getByRole('button', { name: 'Reveal' });
	for (let card = 0; card < 3; card++) {
		await reveal.click();
		await page.getByRole('button', { name: 'Easy' }).click();
	}
	await expect(front).toHaveText('bread');
	await page.getByRole('checkbox', { name: 'Typed' }).check();
	await page.getByRole('button', { name: 'Suspend' }).click();
	await expect(front).toHaveText('milk');
	await expect(page.getByLabel('Answer')).toBeFocused();
});

test('a held Enter does nothing more on a card', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');
	const reveal = page.getByRole('button', { name: 'Reveal' });
	await expect(reveal).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(page.getByRole('button', { name: 'Suspend' })).toBeFocused();
	await page.keyboard.down('Enter');
	await expect(reveal).toBeFocused();
	await page.keyboard.down('Enter');
	await expect(reveal).toBeFocused();
	await expect(page.getByTestId('back')).toHaveCount(0);
	await page.keyboard.up('Enter');
	await page.keyboard.press('Enter');
	await expect(page.getByTestId('back')).toBeVisible();
});

test('the gender drill can be answered with the keyboard alone', async ({ page }) => {
	await page.goto('/flashcards/a1-food/gender');
	const articles = page.getByRole('group', { name: 'Article' });
	await expect(page.getByTestId('lemma')).toHaveText('Brot');
	await expect(articles).toHaveAccessibleDescription('Brot');

	await page.keyboard.press('Tab');
	await expect(page.getByRole('link', { name: 'Back to home' })).toBeFocused();
	for (const article of ['der', 'die', 'das']) {
		await page.keyboard.press('Tab');
		await expect(articles.getByRole('button', { name: article, exact: true })).toBeFocused();
	}
	await page.keyboard.press('Enter');

	await expect(page.getByTestId('feedback')).toHaveText('Correct');
	await expect(page.getByRole('button', { name: 'Next' })).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(page.getByTestId('lemma')).toHaveText('Milch');
});

test('the heading takes focus when the gender drill ends', async ({ page }) => {
	await page.goto('/flashcards/a1-food/gender');
	const articles = page.getByRole('group', { name: 'Article' });
	const next = page.getByRole('button', { name: 'Next' });
	for (const [noun, article] of [
		['Brot', 'das'],
		['Milch', 'die']
	] as const) {
		await expect(page.getByTestId('lemma')).toHaveText(noun);
		await articles.getByRole('button', { name: article, exact: true }).click();
		await next.click();
	}

	await expect(page.getByRole('heading', { name: 'Drill complete' })).toBeFocused();
});

test('the settings page starts with the link home, before the heading', async ({ page }) => {
	await page.goto('/settings');
	await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
	const home = page.getByRole('link', { name: 'Back to home' });

	await expect(
		page.locator('main > :first-child').getByRole('link', { name: 'Back to home' })
	).toHaveCount(1);
	await page.keyboard.press('Tab');
	await expect(home).toBeFocused();
});

test.describe('asking for more cards', () => {
	test.use({ timezoneId: 'UTC' });

	test('the more button takes focus when a session ends, and Enter starts the next', async ({
		page
	}) => {
		await useUpAllowance(page, { kind: 'card', count: 8 });
		await page.goto('/flashcards/a1-food/study');
		const reveal = page.getByRole('button', { name: 'Reveal' });
		const good = page.getByRole('button', { name: 'Good' });
		for (let grades = 0; grades < 4; grades++) {
			await expect(reveal).toBeFocused();
			await page.keyboard.press('Enter');
			await expect(good).toBeFocused();
			await page.keyboard.press('Enter');
		}
		await expect(page.getByTestId('reviewed')).toHaveText('4 reviewed');
		const more = page.getByRole('button', { name: 'Study more (up to 10)' });

		await expect(more).toBeFocused();
		await page.keyboard.press('Tab');
		await expect(
			page.getByTestId('reviewed').locator('xpath=following::a[normalize-space()="Back to home"]')
		).toBeFocused();
		await page.keyboard.press('Shift+Tab');
		await expect(more).toBeFocused();
		await page.keyboard.press('Enter');

		await expect(reveal).toBeFocused();
	});
});

test.describe('a held Enter on the finished screen', () => {
	test.use({ timezoneId: 'UTC' });

	test('does not ask for more cards', async ({ page }) => {
		await useUpAllowance(page, { kind: 'card', count: 8 });
		await page.goto('/flashcards/a1-food/study');
		const reveal = page.getByRole('button', { name: 'Reveal' });
		const good = page.getByRole('button', { name: 'Good' });
		for (let grades = 0; grades < 4; grades++) {
			await expect(reveal).toBeFocused();
			await page.keyboard.press('Enter');
			await expect(good).toBeFocused();
			if (grades < 3) await page.keyboard.press('Enter');
		}
		const more = page.getByRole('button', { name: 'Study more (up to 10)' });

		await page.keyboard.down('Enter');
		await expect(more).toBeFocused();
		await page.keyboard.down('Enter');

		await expect(more).toBeEnabled();
	});
});

test('the heading takes focus when a session ends with nothing more to offer', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');
	const reveal = page.getByRole('button', { name: 'Reveal' });
	const good = page.getByRole('button', { name: 'Good' });
	for (let grades = 0; grades < 6; grades++) {
		await expect(reveal).toBeFocused();
		await page.keyboard.press('Enter');
		await expect(good).toBeFocused();
		await page.getByRole('button', { name: 'Easy' }).focus();
		await page.keyboard.press('Enter');
	}

	await expect(page.getByRole('heading', { name: 'Session complete' })).toBeFocused();
});

test('the heading takes focus when the last card is suspended', async ({ page }) => {
	await suspendAllButOne(page);
	await page.goto('/flashcards/a1-food/study');
	await expect(page.getByRole('button', { name: 'Reveal' })).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(page.getByRole('button', { name: 'Suspend' })).toBeFocused();
	await page.keyboard.press('Enter');

	await expect(page.getByRole('heading', { name: 'Session complete' })).toBeFocused();
});

test('a page that opens with nothing to review takes no focus', async ({ page }) => {
	await page.goto('/review');
	await expect(page.getByText('Nothing to review')).toBeVisible();

	await expect(page.locator('body')).toBeFocused();
});

test.describe('the more button at the end of a session', () => {
	test.use({ timezoneId: 'UTC' });

	test('says that the session ended', async ({ page }) => {
		await useUpAllowance(page, { kind: 'card', count: 8 });
		await page.goto('/flashcards/a1-food/study');
		const reveal = page.getByRole('button', { name: 'Reveal' });
		const good = page.getByRole('button', { name: 'Good' });
		for (let grades = 0; grades < 4; grades++) {
			await expect(reveal).toBeFocused();
			await page.keyboard.press('Enter');
			await expect(good).toBeFocused();
			await page.keyboard.press('Enter');
		}
		const more = page.getByRole('button', { name: 'Study more (up to 10)' });

		await expect(more).toBeFocused();
		await expect(more).toHaveAccessibleDescription(/Session complete.*4 reviewed/);
	});
});

test('a letter typed by keyboard returns to the answer box', async ({ page }) => {
	await page.goto('/grammar/e2e-sein/practice');
	const input = page.getByLabel('Answer');
	const letter = page.getByRole('button', { name: 'ä', exact: true });

	await expect(input).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(page.getByRole('button', { name: 'Check' })).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(letter).toBeFocused();
	await page.keyboard.press('Enter');

	await expect(input).toBeFocused();
	await expect(input).toHaveValue('ä');
});

test('a wrong typed answer can be overridden with the keyboard alone', async ({ page }) => {
	await page.goto('/grammar/e2e-sein/practice');
	const next = page.getByRole('button', { name: 'Next' });
	const override = page.getByRole('button', { name: 'I was right' });

	await expect(page.getByLabel('Answer')).toBeFocused();
	await page.keyboard.type('bist');
	await page.keyboard.press('Enter');
	await expect(next).toBeFocused();
	await expect(page.getByTestId('feedback')).toContainText('Wrong');
	await page.keyboard.press('Tab');
	await expect(override).toBeFocused();
	await page.keyboard.press('Enter');

	await expect(page.getByText('Du ___ mein Freund.')).toBeVisible();
});

test('a word can be marked known with the keyboard alone', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');
	const reveal = page.getByRole('button', { name: 'Reveal' });
	await expect(reveal).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(page.getByRole('button', { name: 'Good' })).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(page.getByRole('button', { name: 'Easy' })).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(page.getByRole('button', { name: 'I know this' })).toBeFocused();

	await page.keyboard.press('Enter');

	await expect(page.getByTestId('front')).toHaveText('die Milch');
	await expect(reveal).toBeFocused();
});

test('a word-order sentence can be built and corrected with the keyboard alone', async ({
	page
}) => {
	const word = (name: string) =>
		page.getByRole('group', { name: 'Words' }).getByRole('button', { name, exact: true });
	const built = (name: string) =>
		page.getByRole('group', { name: 'Your sentence' }).getByRole('button', { name, exact: true });
	const check = page.getByRole('button', { name: 'Check' });
	const press = async (key: string, target: Locator) => {
		await page.keyboard.press(key);
		await expect(target).toBeFocused();
	};

	await page.goto('/grammar/e2e-order/practice');
	await expect(page.getByTestId('order-prompt')).toBeVisible();
	await press('Tab', page.getByRole('link', { name: 'Back to home' }));
	await press('Tab', word('ein Buch'));
	await press('Tab', word('ich'));
	await press('Tab', word('heute'));

	// The focus stays where the added word was.
	await press('Enter', word('lese'));
	await press('Shift+Tab', word('ich'));
	await press('Enter', word('lese'));

	await press('Shift+Tab', word('ein Buch'));
	await press('Shift+Tab', built('ich'));
	await press('Enter', word('ich'));

	await press('Tab', word('lese'));
	await press('Enter', word('ich'));
	await press('Enter', word('ein Buch'));
	await press('Enter', check);
	await expect(check).toHaveAccessibleDescription('Heute lese ich ein Buch');

	await press('Enter', page.getByRole('button', { name: 'Next' }));
	await expect(page.getByTestId('feedback')).toContainText('Correct');
});

test('a held Enter stays in one verb form box', async ({ page }) => {
	await page.goto('/flashcards/b1-verbs/study');
	for (let card = 0; card < 2; card++) {
		await page.getByRole('button', { name: 'Reveal' }).click();
		await page.getByRole('button', { name: 'Easy' }).click();
	}
	await page.getByRole('checkbox', { name: 'Typed' }).check();
	const boxes = page.getByRole('textbox');
	await boxes.nth(0).focus();
	await page.keyboard.down('Enter');
	await expect(boxes.nth(1)).toBeFocused();
	await page.keyboard.down('Enter');
	await expect(boxes.nth(1)).toBeFocused();
	await page.keyboard.up('Enter');
});

test('a held Enter does not move past grammar feedback', async ({ page }) => {
	await page.goto('/grammar/e2e-sein/practice');
	const answer = page.getByRole('textbox', { name: 'Answer' });
	await expect(answer).toBeFocused();
	await page.keyboard.type('bin');
	await page.keyboard.down('Enter');
	await expect(page.getByRole('button', { name: 'Next' })).toBeFocused();
	await page.keyboard.down('Enter');
	await expect(page.getByTestId('feedback')).toBeVisible();
	await page.keyboard.up('Enter');
	await page.keyboard.press('Enter');
	await expect(page.getByTestId('feedback')).toHaveCount(0);
});

test('a held Enter on Next does not skip the next point’s introduction', async ({ page }) => {
	await page.goto('/settings');
	await page.getByRole('radio', { name: 'A1' }).check();
	await expect(page.getByText('Level saved')).toBeVisible();
	await page.goto('/grammar/practice');
	const start = page.getByRole('button', { name: 'Start' });
	await expect(start).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(page.getByRole('textbox', { name: 'Answer' })).toBeFocused();
	await page.keyboard.type('habe');
	await page.keyboard.press('Enter');
	await expect(page.getByRole('button', { name: 'Next' })).toBeFocused();

	await page.keyboard.down('Enter');
	await expect(start).toBeFocused();
	await page.keyboard.down('Enter');

	await expect(start).toBeVisible();
	await page.keyboard.up('Enter');
});

test('the three verb forms can be typed with the keyboard alone', async ({ page }) => {
	await page.goto('/flashcards/b1-verbs/study');
	const reveal = page.getByRole('button', { name: 'Reveal' });
	for (let card = 0; card < 2; card++) {
		await expect(reveal).toBeFocused();
		await page.keyboard.press('Enter');
		await expect(page.getByRole('button', { name: 'Good' })).toBeFocused();
		await page.keyboard.press('Tab');
		await expect(page.getByRole('button', { name: 'Easy' })).toBeFocused();
		await page.keyboard.press('Enter');
	}
	await expect(page.getByTestId('cue')).toBeVisible();
	await page.getByRole('checkbox', { name: 'Typed' }).check();
	const present = page.getByLabel('Present (er/sie/es)', { exact: true });
	const past = page.getByLabel('Past', { exact: true });
	const perfect = page.getByLabel('Perfect', { exact: true });

	await expect(present).toBeFocused();
	await page.keyboard.type('geht');
	await page.keyboard.press('Enter');
	await expect(past).toBeFocused();
	await page.keyboard.type('ging');
	await page.keyboard.press('Enter');
	await expect(perfect).toBeFocused();
	await expect(page.getByTestId('feedback')).toHaveCount(0);
	expect(await reviewLogCount(page)).toBe(2);

	await page.keyboard.type('ist gegangen');
	await page.getByRole('button', { name: 'ß' }).press('Enter');
	await expect(perfect).toBeFocused();
	await page.keyboard.press('Backspace');
	await page.keyboard.press('Enter');

	await expect(page.getByTestId('feedback')).toHaveCount(3);
	await expect(page.getByRole('button', { name: 'Next' })).toBeFocused();
});

test('a level can be chosen on home with the keyboard alone', async ({ page }) => {
	await page.goto('/');
	const a1 = page.getByRole('button', { name: 'A1' });
	const a2 = page.getByRole('button', { name: 'A2' });
	await expect(a1).toBeEnabled();

	await page.keyboard.press('Tab');
	await expect(a1).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(a2).toBeFocused();
	await page.keyboard.press('Enter');

	await expect(a2).toHaveAttribute('aria-pressed', 'true');
	await expect(a2).toBeFocused();
});

test.describe('studying more from home', () => {
	test.use({ timezoneId: 'UTC' });

	test.beforeEach(async ({ page }) => {
		await page.clock.setFixedTime(new Date(SEED_TIME));
		await importLimits(page, { cards: 0, points: 0 });
		await page.goto('/');
	});

	test('moves focus to the new link', async ({ page }) => {
		const more = page.getByRole('button', { name: /^Study more/ });
		await expect(more).toBeVisible();

		await more.focus();
		await page.keyboard.press('Enter');

		await expect(page.getByRole('link', { name: 'Study 6 cards in food' })).toBeFocused();
	});

	// The button keeps focus after a failed save, and a button, unlike a link, repeats its click.
	test('does not press the button again while Enter is held', async ({ page }) => {
		const more = page.getByRole('button', { name: /^Study more/ });
		await expect(more).toBeVisible();
		await breakStorage(page, 'put');

		await more.focus();
		await page.keyboard.down('Enter');
		await expect(page.getByRole('alert')).toBeVisible();
		await expect(more).toBeFocused();
		await more.evaluate((button) => {
			button.addEventListener('click', () => (button.dataset.clicked = 'yes'));
		});
		await page.keyboard.down('Enter');
		await page.keyboard.up('Enter');

		await expect(more).not.toHaveAttribute('data-clicked');
	});
});
