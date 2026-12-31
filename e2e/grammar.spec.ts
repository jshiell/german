import { expect, test, type Page } from '@playwright/test';
import {
	breakStorage,
	clickTwice,
	reviewLogCount,
	useUpAllowance,
	importLimits,
	importRecords,
	scheduledSein,
	repairStorage,
	SEED_TIME
} from './seed.ts';

async function chooseLevel(page: Page, level: string) {
	await page.goto('/settings');
	await page.getByRole('group', { name: 'Level' }).getByRole('radio', { name: level }).check();
	await expect(page.getByText('Level saved')).toBeVisible();
}

for (const path of [
	'/grammar',
	'/grammar/e2e-haben',
	'/grammar/e2e-haben/practice',
	'/grammar/practice',
	'/grammar/zz-nope'
]) {
	test(`${path} links back to the home page`, async ({ page }) => {
		await page.goto(path);

		await page.getByRole('link', { name: 'Back to home' }).click();

		await expect(page).toHaveURL('/');
		await expect(page.getByTestId('dashboard')).toBeVisible();
	});
}

test('the grammar browser lists the points of the chosen level', async ({ page }) => {
	await chooseLevel(page, 'A1');
	await page.goto('/grammar');

	await expect(page.getByRole('link', { name: 'haben in the present tense' })).toBeVisible();
	await page.getByRole('link', { name: 'sein in the present tense' }).click();

	await expect(page).toHaveURL('/grammar/e2e-sein');
});

test('the grammar browser offers practice of what is due', async ({ page }) => {
	await chooseLevel(page, 'A1');
	await page.goto('/grammar');

	const practise = page.getByRole('link', { name: 'Practise due' });
	await expect(practise).toHaveText('Practise due and new points');
	await expect(practise).toHaveAttribute('href', '/grammar/practice');
	await expect(practise.locator('..')).toHaveClass(/\bpending\b/);
});

test('the grammar browser notes a due point, and no other', async ({ page }) => {
	await page.clock.install({ time: new Date(SEED_TIME) });
	await importRecords(page, [scheduledSein(1)], { level: 'A1' });
	await page.goto('/grammar');

	await expect(page.getByRole('link', { name: 'sein in the present tense' })).toContainText('Due');
	const haben = page.getByRole('link', { name: 'haben in the present tense' });
	await expect(haben).toHaveText('haben in the present tense');
});

test('practice of what is due is filled only when something is queued', async ({ page }) => {
	await page.clock.install({ time: new Date('2026-06-01T10:00:00Z') });
	const sein = scheduledSein(1);
	const dueTomorrow = { ...sein, schedule: { ...sein.schedule, dueAt: '2026-06-02T08:00:00Z' } };
	await importRecords(page, [dueTomorrow], { level: 'A1', limits: { cards: 10, points: 0 } });
	await page.goto('/grammar');

	const practise = page.getByRole('link', { name: 'Practise due and new points' });
	await expect(practise).toBeVisible();
	await expect(practise.locator('..')).not.toHaveClass(/\bpending\b/);

	await page.clock.setSystemTime(new Date('2026-06-02T10:00:00Z'));
	await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

	await expect(practise.locator('..')).toHaveClass(/\bpending\b/);
});

test('the grammar browser says when progress cannot be read, and still lists', async ({ page }) => {
	await chooseLevel(page, 'A1');
	await page.addInitScript(() => {
		IDBObjectStore.prototype.getAll = () => {
			throw new DOMException('Quota exceeded', 'QuotaExceededError');
		};
	});

	await page.goto('/grammar');

	await expect(page.getByRole('alert')).toContainText('Progress storage is unavailable');
	await expect(page.getByRole('link', { name: 'Practise due and new points' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'sein in the present tense' })).toBeVisible();
});

test('the grammar browser asks for a level when none is chosen', async ({ page }) => {
	await page.goto('/grammar');

	await page.getByRole('link', { name: 'Settings' }).click();

	await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
});

test('a point page shows its title and explanation, and offers practice', async ({ page }) => {
	await page.goto('/grammar/e2e-sein');

	await expect(
		page.getByRole('heading', { level: 1, name: 'sein in the present tense' })
	).toBeVisible();
	await expect(page.getByText('sein is irregular: ich bin, du bist.')).toBeVisible();
	await expect(page.getByRole('link', { name: 'Practise this point' })).toHaveAttribute(
		'href',
		'/grammar/e2e-sein/practice'
	);
});

test('a typed gap is checked and explained', async ({ page }) => {
	await page.goto('/grammar/e2e-haben/practice');

	await expect(page.getByText('Ich ___ Hunger.')).toBeVisible();
	await page.getByLabel('Answer').fill('habe');
	await page.getByRole('button', { name: 'Check' }).click();

	await expect(page.getByTestId('feedback')).toHaveText('Correct');
	await expect(page.getByText('Ich habe Hunger.')).toBeVisible();
	await expect(page.getByText('I am hungry.')).toBeVisible();
	// A right answer needs no explanation, so it is folded away until asked for.
	await expect(page.getByText('haben: ich habe, du hast.')).toBeHidden();
	await page.locator('summary', { hasText: 'Explanation' }).click();
	await expect(page.getByText('haben: ich habe, du hast.')).toBeVisible();
});

test('guard: a wrong answer shows its explanation unfolded', async ({ page }) => {
	await page.goto('/grammar/e2e-sein/practice');
	await page.getByLabel('Answer').fill('bist');
	await page.getByRole('button', { name: 'Check' }).click();

	await expect(page.getByText('sein is irregular: ich bin, du bist.')).toBeVisible();
});

test('a blank line in an explanation starts a new paragraph on the point page', async ({
	page
}) => {
	await page.goto('/grammar/e2e-haben');

	await expect(page.getByTestId('explanation').locator('p')).toHaveText([
		'haben: ich habe, du hast.',
		'Use it for what you have.'
	]);
});

test('a blank line in an explanation starts a new paragraph in the feedback', async ({ page }) => {
	await page.goto('/grammar/e2e-haben/practice');
	await page.getByLabel('Answer').fill('habe');
	await page.getByRole('button', { name: 'Check' }).click();

	await expect(page.getByTestId('explanation').locator('p')).toHaveText([
		'haben: ich habe, du hast.',
		'Use it for what you have.'
	]);
});

test('the next review of a point moves on to its next sentence', async ({ page }) => {
	await page.goto('/grammar/e2e-sein/practice');

	await expect(page.getByText('Ich ___ müde.')).toBeVisible();
	await page.getByLabel('Answer').fill('bin');
	await page.getByRole('button', { name: 'Check' }).click();
	await page.getByRole('button', { name: 'Next' }).click();

	await expect(page.getByText('Du ___ mein Freund.')).toBeVisible();
});

test('a choice gap offers rotated options and explains a wrong pick', async ({ page }) => {
	await page.goto('/grammar/e2e-sein/practice');
	await page.getByLabel('Answer').fill('bin');
	await page.getByRole('button', { name: 'Check' }).click();
	await page.getByRole('button', { name: 'Next' }).click();

	const options = page.getByRole('group', { name: 'Options' }).getByRole('button');
	await expect(options).toHaveText(['seid', 'bist', 'bin', 'ist']);
	await options.filter({ hasText: 'bin' }).click();

	await expect(page.getByTestId('feedback')).toHaveText('Wrong. You chose bin. Expected bist');
	await expect(page.getByText('Du bist mein Freund.')).toBeVisible();
	await expect(page.getByText('sein is irregular: ich bin, du bist.')).toBeVisible();
});

test('a choice gap moves the right option on when its sentence comes round again', async ({
	page
}) => {
	await importRecords(page, [scheduledSein(5)]);
	await page.goto('/grammar/e2e-sein/practice');

	await expect(page.getByTestId('sentence')).toHaveText('Du ___ mein Freund.');
	await expect(page.getByRole('group', { name: 'Options' }).getByRole('button')).toHaveText([
		'bin',
		'ist',
		'seid',
		'bist'
	]);
});

test('a typed answer that differs only in case is accepted with a note', async ({ page }) => {
	await page.goto('/grammar/e2e-sein/practice');
	await page.getByLabel('Answer').fill('Bin');
	await page.getByRole('button', { name: 'Check' }).click();

	await expect(page.getByTestId('feedback')).toHaveText(
		'Correct, written with different capitalisation. Expected bin'
	);
});

test('a wrong typed answer is shown and the point comes round again', async ({ page }) => {
	await page.goto('/grammar/e2e-sein/practice');
	await page.getByLabel('Answer').fill('bist');
	await page.getByRole('button', { name: 'Check' }).click();

	await expect(page.getByTestId('feedback')).toHaveText('Wrong. You wrote bist. Expected bin');
	await expect(page.getByTestId('typed').locator('.miss')).toHaveText('st');
	await expect(page.getByTestId('expected').locator('.miss')).toHaveText('n');
	await page.getByRole('button', { name: 'Next' }).click();

	await expect(page.getByText('Du ___ mein Freund.')).toBeVisible();
	await expect(page.getByRole('group', { name: 'Options' })).toBeVisible();
});

test('a wrong typed gap names the noun gender', async ({ page }) => {
	await page.goto('/grammar/e2e-haben/practice');
	await page.getByLabel('Answer').fill('hast');
	await page.getByRole('button', { name: 'Check' }).click();

	await expect(page.getByTestId('feedback')).toContainText('Wrong.');
	await expect(page.getByTestId('gender-note')).toHaveText('Hunger is masculine (der Hunger)');
});

test('a wrong choice gap names the noun gender', async ({ page }) => {
	await page.goto('/grammar/e2e-sein/practice');
	await page.getByLabel('Answer').fill('bin');
	await page.getByRole('button', { name: 'Check' }).click();
	await page.getByRole('button', { name: 'Next' }).click();
	await page
		.getByRole('group', { name: 'Options' })
		.getByRole('button', { name: 'ist', exact: true })
		.click();

	await expect(page.getByTestId('feedback')).toHaveText('Wrong. You chose ist. Expected bist');
	await expect(page.getByTestId('gender-note')).toHaveText('Freund is masculine (der Freund)');
});

test('guard: a correct answer shows no gender note', async ({ page }) => {
	await page.goto('/grammar/e2e-haben/practice');
	await page.getByLabel('Answer').fill('habe');
	await page.getByRole('button', { name: 'Check' }).click();

	await expect(page.getByTestId('feedback')).toHaveText('Correct');
	await expect(page.getByTestId('gender-note')).toHaveCount(0);
});

test('guard: a wrong answer on an item without a noun shows no gender note', async ({ page }) => {
	await page.goto('/grammar/e2e-sein/practice');
	await page.getByLabel('Answer').fill('bist');
	await page.getByRole('button', { name: 'Check' }).click();

	await expect(page.getByTestId('feedback')).toContainText('Wrong.');
	await expect(page.getByTestId('gender-note')).toHaveCount(0);
});

async function answerTyped(page: Page, sentence: string, answer: string) {
	await expect(page.getByTestId('sentence')).toHaveText(sentence);
	await page.getByLabel('Answer').fill(answer);
	await page.getByRole('button', { name: 'Check' }).click();
	await expect(page.getByTestId('feedback')).toHaveText('Correct');
	await page.getByRole('button', { name: 'Next' }).click();
}

/** Leaves the introduction that mixed practice shows before a new point. */
async function startPoint(page: Page) {
	await page.getByRole('button', { name: 'Start' }).click();
}

test('level practice asks for a level when none is chosen', async ({ page }) => {
	await page.goto('/grammar/practice');

	await page.getByRole('link', { name: 'Settings' }).click();

	await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
});

test('level practice runs the due points to a summary, then has nothing left', async ({ page }) => {
	await chooseLevel(page, 'A1');
	await page.goto('/grammar/practice');

	await expect(page.getByRole('heading', { level: 1, name: 'Grammar practice' })).toBeVisible();
	await startPoint(page);
	await answerTyped(page, 'Ich ___ Hunger.', 'habe');
	await startPoint(page);
	await answerTyped(page, 'Ich ___ müde.', 'bin');
	await answerTyped(page, 'Ich ___ Hunger.', 'habe');
	await expect(page.getByTestId('sentence')).toHaveText('Du ___ mein Freund.');
	await page.getByRole('group', { name: 'Options' }).getByRole('button', { name: 'bist' }).click();
	await expect(page.getByTestId('feedback')).toHaveText('Correct');
	await page.getByRole('button', { name: 'Next' }).click();

	await expect(page.getByTestId('reviewed')).toHaveText('4 reviewed');

	await page.reload();

	await expect(page.getByText('Nothing to practise')).toBeVisible();
});

async function finishLevelPractice(page: Page) {
	await chooseLevel(page, 'A1');
	await page.goto('/grammar/practice');
	await startPoint(page);
	await answerTyped(page, 'Ich ___ Hunger.', 'habe');
	await startPoint(page);
	await answerTyped(page, 'Ich ___ müde.', 'bin');
	await answerTyped(page, 'Ich ___ Hunger.', 'habe');
	await page.getByRole('group', { name: 'Options' }).getByRole('button', { name: 'bist' }).click();
	await page.getByRole('button', { name: 'Next' }).click();
	await expect(page.getByTestId('reviewed')).toHaveText('4 reviewed');
}

test('the finished level practice offers a way back home', async ({ page }) => {
	await finishLevelPractice(page);

	const finishedHome = page
		.getByTestId('reviewed')
		.locator('xpath=following::a[normalize-space()="Back to home"]');
	await expect(finishedHome).toBeVisible();
	await finishedHome.click();

	await expect(page).toHaveURL('/');
	await expect(page.getByTestId('dashboard')).toBeVisible();
});

test('the empty level practice offers a way back home', async ({ page }) => {
	await finishLevelPractice(page);

	await page.reload();

	const emptyHome = page
		.getByText('Nothing to practise')
		.locator('xpath=following::a[normalize-space()="Back to home"]');
	await expect(emptyHome).toBeVisible();
	await emptyHome.click();
	await expect(page).toHaveURL('/');
	await expect(page.getByTestId('dashboard')).toBeVisible();
});

test('level practice queues only the points not yet answered', async ({ page }) => {
	await chooseLevel(page, 'A1');
	await page.goto('/grammar/e2e-haben/practice');
	await answerTyped(page, 'Ich ___ Hunger.', 'habe');
	await answerTyped(page, 'Ich ___ Hunger.', 'habe');
	await expect(page.getByTestId('reviewed')).toHaveText('2 reviewed');

	await page.goto('/grammar/practice');
	await startPoint(page);

	await expect(page.getByTestId('sentence')).toHaveText('Ich ___ müde.');
});

test('an unknown grammar point is not found', async ({ page }) => {
	await page.goto('/grammar/zz-nope');

	await expect(page.getByText('Page not found')).toBeVisible();
});

test('the outcome is announced through a status region that is there before the answer', async ({
	page
}) => {
	await page.goto('/grammar/e2e-sein/practice');
	const status = page.getByRole('status');
	await expect(page.getByTestId('sentence')).toBeVisible();
	await expect(status).toHaveText('');

	await page.getByLabel('Answer').fill('bin');
	await page.getByRole('button', { name: 'Check' }).click();

	await expect(status).toHaveText('Correct');
});

test.describe('asking for more points', () => {
	test.use({ timezoneId: 'UTC' });

	test('level practice offers more once the day’s limit is used, and keeps them after a reload', async ({
		page
	}) => {
		await useUpAllowance(page, { kind: 'point', count: 5 });
		await page.goto('/grammar/practice');
		await expect(page.getByText('Nothing to practise')).toBeVisible();

		await page.getByRole('button', { name: 'Practise more (up to 5)' }).click();
		await startPoint(page);

		await expect(page.getByTestId('sentence')).toBeVisible();
		await page.reload();
		await startPoint(page);
		await expect(page.getByTestId('sentence')).toBeVisible();
	});

	test('the one-point page never offers more', async ({ page }) => {
		await page.clock.install({ time: new Date('2026-06-01T12:00:00Z') });
		await page.goto('/grammar/e2e-haben/practice');
		await answerTyped(page, 'Ich ___ Hunger.', 'habe');
		await answerTyped(page, 'Ich ___ Hunger.', 'habe');
		await expect(page.getByText('Session complete')).toBeVisible();

		await expect(page.getByRole('button', { name: /more/ })).toHaveCount(0);
	});
});

test('a word of a gap sentence gives no article until the gap is answered', async ({ page }) => {
	const definitionUnder = (testId: string) =>
		page.locator(`[data-testid="${testId}"] + [data-testid="definition"]`);
	await page.goto('/grammar/e2e-haben/practice');

	await page.getByTestId('sentence').getByRole('button', { name: 'Hunger' }).click();
	await expect(definitionUnder('sentence')).toHaveText('Hunger: hunger');

	await page.getByLabel('Answer').fill('habe');
	await page.getByRole('button', { name: 'Check' }).click();
	await page.getByTestId('filled').getByRole('button', { name: 'Hunger' }).click();
	await expect(definitionUnder('filled')).toHaveText('der Hunger: hunger');
});

test('a double-click on Check saves one grammar review', async ({ page }) => {
	await page.goto('/grammar/e2e-haben/practice');
	const answerField = page.getByLabel('Answer');
	await answerField.fill('habe');

	await clickTwice(page.getByRole('button', { name: 'Check' }));

	await page.getByRole('button', { name: 'Next' }).click();
	await answerField.fill('habe');
	await page.getByRole('button', { name: 'Check' }).click();
	await expect(page.getByTestId('feedback')).toHaveText('Correct');
	expect(await reviewLogCount(page)).toBe(2);
});

test('a double-click on an option saves one review', async ({ page }) => {
	await page.goto('/grammar/e2e-sein/practice');
	const answerField = page.getByLabel('Answer');
	const check = page.getByRole('button', { name: 'Check' });
	const next = page.getByRole('button', { name: 'Next' });
	await answerField.fill('bin');
	await check.click();
	await next.click();

	// A wrong option, so that the point comes round again.
	await clickTwice(
		page.getByRole('group', { name: 'Options' }).getByRole('button', { name: 'bin', exact: true })
	);

	await next.click();
	await answerField.fill('bin');
	await check.click();
	await expect(page.getByTestId('feedback')).toHaveText('Correct');
	expect(await reviewLogCount(page)).toBe(3);
});

test('the answer box leaves what is typed alone', async ({ page }) => {
	await page.goto('/grammar/e2e-sein/practice');
	const input = page.getByLabel('Answer');

	await expect(input).toHaveAttribute('autocapitalize', 'off');
	await expect(input).toHaveAttribute('autocorrect', 'off');
	await expect(input).toHaveAttribute('spellcheck', 'false');
});

test('a letter button types its letter at the cursor', async ({ page }) => {
	await page.goto('/grammar/e2e-sein/practice');
	const input = page.getByLabel('Answer');
	await input.fill('Mdchen');
	await input.press('Home');
	await input.press('ArrowRight');

	await page
		.getByRole('group', { name: 'German letters' })
		.getByRole('button', { name: 'ä', exact: true })
		.click();

	await expect(input).toHaveValue('Mädchen');
	await page.getByRole('button', { name: 'Check' }).click();
	await expect(page.getByTestId('feedback')).toHaveText('Wrong. You wrote Mädchen. Expected bin');
});

test('clicking a letter button does not leave the answer box', async ({ page }) => {
	await page.goto('/grammar/e2e-sein/practice');
	const input = page.getByLabel('Answer');
	await expect(input).toBeFocused();
	// A blur closes a phone's keyboard.
	await input.evaluate((box) => {
		box.dataset.blurs = '0';
		box.addEventListener('blur', () => (box.dataset.blurs = String(Number(box.dataset.blurs) + 1)));
	});

	await page.getByRole('button', { name: 'ä', exact: true }).click();

	await expect(input).toHaveValue('ä');
	await expect(input).toHaveAttribute('data-blurs', '0');
});

test('a wrong typed gap is saved on Next', async ({ page }) => {
	await page.goto('/grammar/e2e-sein/practice');
	await page.getByLabel('Answer').fill('bist');
	await page.getByRole('button', { name: 'Check' }).click();

	await expect(page.getByTestId('feedback')).toHaveText('Wrong. You wrote bist. Expected bin');
	expect(await reviewLogCount(page)).toBe(0);
	await page.getByRole('button', { name: 'Next' }).click();

	await expect(page.getByText('Du ___ mein Freund.')).toBeVisible();
	expect(await reviewLogCount(page)).toBe(1);
});

test('“I was right” counts a wrong typed gap as Good', async ({ page }) => {
	await page.goto('/grammar/e2e-sein/practice');
	await page.getByLabel('Answer').fill('bist');
	await page.getByRole('button', { name: 'Check' }).click();
	await page.getByRole('button', { name: 'I was right' }).click();

	await page.getByRole('button', { name: 'bist' }).click();
	await page.getByRole('button', { name: 'Next' }).click();

	await expect(page.getByTestId('reviewed')).toHaveText('2 reviewed');
	await expect(page.getByTestId('grade-counts')).toContainText('Again 0, Hard 0, Good 2, Easy 0');
});

async function answerSein(page: Page, answer: string) {
	await page.goto('/grammar/e2e-sein/practice');
	await page.getByLabel('Answer').fill(answer);
	await page.getByRole('button', { name: 'Check' }).click();
	await expect(page.getByTestId('feedback')).toBeVisible();
}

test('only a wrong typed answer offers “I was right”', async ({ page }) => {
	const override = page.getByRole('button', { name: 'I was right' });
	await answerSein(page, 'bin');
	await expect(page.getByRole('button', { name: 'Next' })).toBeVisible();
	await expect(override).toHaveCount(0);

	await page.getByRole('button', { name: 'Next' }).click();
	await page.getByRole('button', { name: 'seid' }).click();

	await expect(page.getByTestId('feedback')).toContainText('Wrong');
	await expect(override).toHaveCount(0);
});

for (const name of ['I was right', 'Next']) {
	test(`a double click on “${name}” after a wrong answer saves one review`, async ({ page }) => {
		await answerSein(page, 'bist');

		await clickTwice(page.getByRole('button', { name }));

		await expect(page.getByText('Du ___ mein Freund.')).toBeVisible();
		expect(await reviewLogCount(page)).toBe(1);
	});
}

test('“I was right” then Next at once saves one review, as Good', async ({ page }) => {
	await answerSein(page, 'bist');

	await page.getByRole('button', { name: 'I was right' }).evaluate((override) => {
		const next = [...document.querySelectorAll('button')].find(
			(button) => button.textContent?.trim() === 'Next'
		);
		(override as HTMLElement).click();
		next!.click();
	});

	await expect(page.getByText('Du ___ mein Freund.')).toBeVisible();
	expect(await reviewLogCount(page)).toBe(1);
	await page.getByRole('button', { name: 'bist' }).click();
	await page.getByRole('button', { name: 'Next' }).click();
	await expect(page.getByTestId('grade-counts')).toContainText('Again 0, Hard 0, Good 2, Easy 0');
});

test('leaving before Next saves nothing', async ({ page }) => {
	await answerSein(page, 'bist');

	await page.reload();

	await expect(page.getByText('Ich ___ müde.')).toBeVisible();
	expect(await reviewLogCount(page)).toBe(0);
});

test('a grammar limit of 0 offers no new points until more are asked for', async ({ page }) => {
	await importLimits(page, { cards: 0, points: 0 });

	await page.goto('/grammar/practice');

	await expect(page.getByText('Nothing to practise')).toBeVisible();
	await page.getByRole('button', { name: 'Practise more (up to 5)' }).click();
	await startPoint(page);
	await expect(page.getByRole('button', { name: 'Check' })).toBeVisible();
});

test('an answer that cannot be saved stays in the box, and can be checked again', async ({
	page
}) => {
	await page.goto('/grammar/e2e-haben/practice');
	await expect(page.getByText('Ich ___ Hunger.')).toBeVisible();
	await page.getByLabel('Answer').fill('habe');
	await breakStorage(page, 'put');

	await page.getByRole('button', { name: 'Check' }).click();

	await expect(page.getByRole('alert')).toHaveText('Not saved, try again: Quota exceeded');
	await expect(page.getByLabel('Answer')).toHaveValue('habe');
	await repairStorage(page);
	await page.getByRole('button', { name: 'Check' }).click();

	await expect(page.getByTestId('feedback')).toHaveText('Correct');
	await expect(page.getByRole('alert')).toHaveCount(0);
});

test('a failed save is in view from the button that was pressed', async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 250 });
	await page.goto('/grammar/e2e-sein/practice');
	await page.getByLabel('Answer').fill('bist');
	await page.getByRole('button', { name: 'Check' }).click();
	await expect(page.getByTestId('feedback')).toBeVisible();
	await breakStorage(page, 'put');

	await page.getByRole('button', { name: 'Next' }).click();
	// However far down the button was, the message must still be in view.
	await expect(page.getByRole('alert')).toBeAttached();
	await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

	await expect(page.getByRole('alert')).toBeInViewport();
	await repairStorage(page);
	await page.getByRole('button', { name: 'Next' }).click();

	await expect(page.getByText('Du ___ mein Freund.')).toBeVisible();
	await expect(page.getByRole('alert')).toHaveCount(0);
});

test('practice of one point counts it as left', async ({ page }) => {
	await page.goto('/grammar/e2e-haben/practice');

	await expect(page.getByTestId('progress')).toHaveText('1 point left');
});

test('mixed practice counts the points left', async ({ page }) => {
	await chooseLevel(page, 'A1');
	await page.goto('/grammar/practice');

	await expect(page.getByTestId('progress')).toHaveText('2 points left');
});

const HABEN = 'haben in the present tense';
const SEIN = 'sein in the present tense';

test('a new point is introduced before it is asked about', async ({ page }) => {
	await chooseLevel(page, 'A1');
	await page.goto('/grammar/practice');

	await expect(page.getByRole('heading', { level: 2, name: HABEN })).toBeVisible();
	await expect(page.getByTestId('sentence')).toHaveCount(0);
	await expect(page.getByTestId('progress')).toHaveText('2 points left');
	const start = page.getByRole('button', { name: 'Start' });
	await expect(start).toBeFocused();
	await expect(start).toHaveAccessibleDescription(/ich habe, du hast\..*what you have\./);

	await start.click();

	await expect(page.getByTestId('sentence')).toHaveText('Ich ___ Hunger.');
	await expect(page.getByLabel('Answer')).toBeFocused();
});

test('guard: practice of one point, chosen from its page, has no introduction', async ({
	page
}) => {
	await page.goto('/grammar/e2e-haben/practice');

	await expect(page.getByTestId('sentence')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Start' })).toHaveCount(0);
});

test('guard: a point answered on an earlier day has no introduction', async ({ page }) => {
	await page.clock.install({ time: new Date('2026-06-01T12:00:00Z') });
	await chooseLevel(page, 'A1');
	await page.goto('/grammar/e2e-haben/practice');
	await answerTyped(page, 'Ich ___ Hunger.', 'habe');
	await answerTyped(page, 'Ich ___ Hunger.', 'habe');
	await expect(page.getByTestId('reviewed')).toHaveText('2 reviewed');

	await page.clock.setSystemTime(new Date('2026-07-01T12:00:00Z'));
	await page.goto('/grammar/practice');

	await expect(page.getByTestId('sentence')).toContainText('___');
	await expect(page.getByRole('button', { name: 'Start' })).toHaveCount(0);
});

test.describe('the introduction on a small screen', () => {
	test.use({ viewport: { width: 375, height: 180 } });

	test('shows the title of each new point, from the top or after Next', async ({ page }) => {
		await chooseLevel(page, 'A1');
		await page.goto('/grammar/practice');
		await expect(page.getByRole('button', { name: 'Start' })).toBeFocused();
		await expect(page.getByRole('heading', { level: 2, name: HABEN })).toBeInViewport();

		await page.getByRole('button', { name: 'Start' }).click();
		await answerTyped(page, 'Ich ___ Hunger.', 'habe');

		await expect(page.getByRole('button', { name: 'Start' })).toBeFocused();
		await expect(page.getByRole('heading', { level: 2, name: SEIN })).toBeInViewport();
	});
});
