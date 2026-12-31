import { expect, test, type Locator, type Page } from '@playwright/test';
import {
	breakStorage,
	clickTwice,
	holdSettings,
	importLimits,
	importRecords,
	lastReview,
	reachEnglishCards,
	releaseSettings,
	repairStorage,
	reviewLogCount,
	scheduledBrot,
	SEED_TIME,
	suspendAllButOne,
	suspendedCard,
	useUpAllowance
} from './seed.ts';

async function chooseLevel(page: Page, level: string) {
	await page.goto('/settings');
	await page.getByRole('group', { name: 'Level' }).getByRole('radio', { name: level }).check();
	await expect(page.getByText('Level saved')).toBeVisible();
}

test('the deck browser lists the decks of the chosen level', async ({ page }) => {
	await chooseLevel(page, 'A1');
	await page.goto('/flashcards');

	const food = page.getByRole('link', { name: 'food' });
	await expect(food).toHaveText('Food');
	await food.click();

	await expect(page).toHaveURL('/flashcards/a1-food');
});

test('the deck browser notes a started deck', async ({ page }) => {
	await page.clock.install({ time: new Date(SEED_TIME) });
	await importRecords(page, [scheduledBrot(1, SEED_TIME)], { level: 'A1' });
	await page.goto('/flashcards');

	await expect(page.getByRole('link', { name: 'Food' })).toContainText(
		'1 of 6 cards started · 1 due'
	);
});

test('the deck browser notes nothing on an untouched deck', async ({ page }) => {
	await chooseLevel(page, 'A1');
	await page.goto('/flashcards');

	const food = page.getByRole('link', { name: 'Food' });
	await expect(food).toBeVisible();
	await expect(food).not.toContainText('started');
});

test('the deck browser says when progress cannot be read, and still lists', async ({ page }) => {
	await chooseLevel(page, 'A1');
	await page.addInitScript(() => {
		IDBObjectStore.prototype.getAll = () => {
			throw new DOMException('Quota exceeded', 'QuotaExceededError');
		};
	});

	await page.goto('/flashcards');

	await expect(page.getByRole('alert')).toContainText('Progress storage is unavailable');
	await expect(page.getByRole('link', { name: 'Food' })).toBeVisible();
});

test('a deck overview offers study and the gender drill', async ({ page }) => {
	await page.goto('/flashcards/a1-food');

	await expect(page.getByRole('heading', { level: 1, name: 'food' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Study' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Gender drill' })).toBeVisible();
});

for (const path of [
	'/flashcards',
	'/flashcards/a1-food',
	'/flashcards/a1-food/study',
	'/flashcards/a1-food/gender',
	'/flashcards/zz-nope'
]) {
	test(`${path} links back to the home page`, async ({ page }) => {
		await page.goto(path);

		await page.getByRole('link', { name: 'Back to home' }).click();

		await expect(page).toHaveURL('/');
		await expect(page.getByTestId('dashboard')).toBeVisible();
	});
}

test('an unknown deck is not found', async ({ page }) => {
	await page.goto('/flashcards/zz-nope');

	await expect(page.getByText('Page not found')).toBeVisible();
});

test('the study page shows a card front and reveals its back', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');

	await expect(page.getByTestId('front')).toHaveText('das Brot');
	await page.getByRole('button', { name: 'Reveal' }).click();

	await expect(page.getByTestId('back')).toHaveText('bread');
});

test('a revealed card shows its example, and the plural of a noun that has one', async ({
	page
}) => {
	await page.goto('/flashcards/a1-food/study');

	await expect(page.getByTestId('front')).toHaveText('das Brot');
	await expect(page.getByTestId('details')).toHaveCount(0);
	await page.getByRole('button', { name: 'Reveal' }).click();

	await expect(page.getByTestId('example-de')).toHaveText('Ich esse Brot.');
	await expect(page.getByTestId('example-en')).toHaveText('I eat bread.');
	await expect(page.getByTestId('plural')).toHaveText('Plural: die Brote');

	await page.getByRole('button', { name: 'Easy' }).click();
	await expect(page.getByTestId('front')).toHaveText('die Milch');
	await page.getByRole('button', { name: 'Reveal' }).click();

	await expect(page.getByTestId('example-de')).toHaveText('Ich trinke Milch.');
	await expect(page.getByTestId('plural')).toHaveCount(0);
});

test('grading a card saves it and shows the next one', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');
	await page.getByRole('button', { name: 'Reveal' }).click();

	await page.getByRole('button', { name: 'Easy' }).click();
	await expect(page.getByTestId('front')).toHaveText('die Milch');

	await page.reload();
	await expect(page.getByTestId('front')).toHaveText('die Milch');
});

test('the finished session offers a way back home', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');
	for (let i = 0; i < 6; i++) {
		await page.getByRole('button', { name: 'Reveal' }).click();
		await page.getByRole('button', { name: 'Easy' }).click();
	}
	await expect(page.getByTestId('reviewed')).toHaveText('6 reviewed');

	const home = page
		.getByTestId('reviewed')
		.locator('xpath=following::a[normalize-space()="Back to home"]');
	await expect(home).toBeVisible();
	await home.click();

	await expect(page).toHaveURL('/');
	await expect(page.getByTestId('dashboard')).toBeVisible();
});

test('grading every card easy ends the session with a summary', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');

	for (let i = 0; i < 6; i++) {
		await page.getByRole('button', { name: 'Reveal' }).click();
		await page.getByRole('button', { name: 'Easy' }).click();
	}

	await expect(page.getByTestId('reviewed')).toHaveText('6 reviewed');
	await expect(page.getByTestId('grade-counts')).toContainText('Again 0, Hard 0, Good 0, Easy 6');
});

test('the study page counts the cards left, and a repeated card does not lower it', async ({
	page
}) => {
	await page.goto('/flashcards/a1-food/study');
	const front = page.getByTestId('front');
	const progress = page.getByTestId('progress');
	const gradeAs = async (name: string) => {
		await page.getByRole('button', { name: 'Reveal' }).click();
		await page.getByRole('button', { name: name }).click();
	};
	await expect(progress).toHaveText('6 cards left');

	await gradeAs('Good');
	await expect(front).toHaveText('die Milch');
	await expect(progress).toHaveText('6 cards left');

	const steps: [next: string, left: string][] = [
		['trinken', '5 cards left'],
		['bread', '4 cards left'],
		['milk', '3 cards left'],
		['to drink', '2 cards left'],
		['das Brot', '1 card left']
	];
	for (const [next, left] of steps) {
		await gradeAs('Easy');
		await expect(front).toHaveText(next);
		await expect(progress).toHaveText(left);
	}

	await gradeAs('Good');
	await expect(page.getByTestId('reviewed')).toHaveText('7 reviewed');
	await expect(progress).toHaveCount(0);

	await page.reload();

	await expect(page.getByText('Nothing to study')).toBeVisible();
	await expect(progress).toHaveCount(0);
});

test('after a finished session there is nothing to study', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');
	for (let i = 0; i < 6; i++) {
		await page.getByRole('button', { name: 'Reveal' }).click();
		await page.getByRole('button', { name: 'Easy' }).click();
	}

	await expect(page.getByTestId('reviewed')).toHaveText('6 reviewed');

	await page.reload();

	await expect(page.getByText('Nothing to study')).toBeVisible();
});

test('a new card graded good twice leaves the session', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');

	await page.getByRole('button', { name: 'Reveal' }).click();
	await page.getByRole('button', { name: 'Good' }).click();
	for (let i = 0; i < 5; i++) {
		await page.getByRole('button', { name: 'Reveal' }).click();
		await page.getByRole('button', { name: 'Easy' }).click();
	}
	await expect(page.getByTestId('front')).toHaveText('das Brot');
	await page.getByRole('button', { name: 'Reveal' }).click();
	await page.getByRole('button', { name: 'Good' }).click();

	await expect(page.getByTestId('reviewed')).toHaveText('7 reviewed');
});

test('a card graded again comes round again in the session', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');

	await page.getByRole('button', { name: 'Reveal' }).click();
	await page.getByRole('button', { name: 'Again' }).click();
	for (let i = 0; i < 5; i++) {
		await page.getByRole('button', { name: 'Reveal' }).click();
		await page.getByRole('button', { name: 'Easy' }).click();
	}

	await expect(page.getByTestId('front')).toHaveText('das Brot');
});

test('typing the German for an English card is marked correct', async ({ page }) => {
	await reachEnglishCards(page);
	await page.getByRole('checkbox', { name: 'Typed' }).check();

	await page.getByLabel('Answer').fill('Brot');
	await page.getByRole('button', { name: 'Check' }).click();

	await expect(page.getByTestId('feedback')).toHaveText('Correct');
	await page.getByRole('button', { name: 'Next' }).click();
	await expect(page.getByTestId('front')).toHaveText('milk');
});

test('typing an alternative answer is marked correct', async ({ page }) => {
	await reachEnglishCards(page);
	await page.getByRole('checkbox', { name: 'Typed' }).check();

	await page.getByLabel('Answer').fill('Laib');
	await page.getByRole('button', { name: 'Check' }).click();

	await expect(page.getByTestId('feedback')).toHaveText('Correct');
});

test('a typed answer is announced through a status region that is there before it', async ({
	page
}) => {
	await reachEnglishCards(page);
	await page.getByRole('checkbox', { name: 'Typed' }).check();
	const status = page.getByRole('status');
	await expect(status).toHaveText('');

	await page.getByLabel('Answer').fill('Brot');
	await page.getByRole('button', { name: 'Check' }).click();

	await expect(status).toHaveText('Correct');
});

test('a typed answer that differs only in case is accepted with a note and graded good', async ({
	page
}) => {
	await reachEnglishCards(page);
	await page.getByRole('checkbox', { name: 'Typed' }).check();

	await page.getByLabel('Answer').fill('brot');
	await page.getByRole('button', { name: 'Check' }).click();

	await expect(page.getByTestId('feedback')).toHaveText(
		'Correct, written with different capitalisation. Expected Brot'
	);
	await page.getByRole('button', { name: 'Next' }).click();

	await page.getByRole('checkbox', { name: 'Typed' }).uncheck();
	for (let i = 0; i < 3; i++) {
		await page.getByRole('button', { name: 'Reveal' }).click();
		await page.getByRole('button', { name: 'Easy' }).click();
	}

	await expect(page.getByTestId('reviewed')).toHaveText('7 reviewed');
	await expect(page.getByTestId('grade-counts')).toContainText('Again 0, Hard 0, Good 1, Easy 6');
});

test('typed feedback shows the example and plural outside the status region', async ({ page }) => {
	await reachEnglishCards(page);
	await page.getByRole('checkbox', { name: 'Typed' }).check();
	await page.getByLabel('Answer').fill('Brot');
	await page.getByRole('button', { name: 'Check' }).click();

	await expect(page.getByTestId('example-de')).toHaveText('Ich esse Brot.');
	await expect(page.getByTestId('example-en')).toHaveText('I eat bread.');
	await expect(page.getByTestId('plural')).toHaveText('Plural: die Brote');
	await expect(page.getByRole('status').getByTestId('details')).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Next' })).toBeFocused();
});

test('a wrong typed answer shows the expected form and repeats the card', async ({ page }) => {
	await reachEnglishCards(page);
	await page.getByRole('checkbox', { name: 'Typed' }).check();

	await page.getByLabel('Answer').fill('Käse');
	await page.getByRole('button', { name: 'Check' }).click();

	await expect(page.getByTestId('feedback')).toContainText('Expected das Brot');
	await expect(page.getByTestId('feedback')).toHaveText('Wrong. You wrote Käse. Expected das Brot');
	await page.getByRole('button', { name: 'Next' }).click();
	await expect(page.getByTestId('front')).toHaveText('milk');
	await page.getByRole('checkbox', { name: 'Typed' }).uncheck();
	for (let i = 0; i < 2; i++) {
		await page.getByRole('button', { name: 'Reveal' }).click();
		await page.getByRole('button', { name: 'Easy' }).click();
	}
	await expect(page.getByTestId('front')).toHaveText('bread');
});

test('a letter button replaces the selected text', async ({ page }) => {
	await reachEnglishCards(page);
	await page.getByRole('checkbox', { name: 'Typed' }).check();
	const input = page.getByLabel('Answer');
	await input.fill('Kaese');
	await input.evaluate((box: HTMLInputElement) => box.setSelectionRange(1, 3));

	await page.getByRole('button', { name: 'ä', exact: true }).click();

	await expect(input).toHaveValue('Käse');
});

test('a wrong typed answer is saved on Next', async ({ page }) => {
	await reachEnglishCards(page);
	await page.getByRole('checkbox', { name: 'Typed' }).check();
	await page.getByLabel('Answer').fill('Käse');
	await page.getByRole('button', { name: 'Check' }).click();

	await expect(page.getByTestId('feedback')).toContainText('Expected das Brot');
	expect(await reviewLogCount(page)).toBe(3);
	await page.getByRole('button', { name: 'Next' }).click();

	await expect(page.getByTestId('front')).toHaveText('milk');
	expect(await reviewLogCount(page)).toBe(4);
});

test('“I was right” counts a wrong typed answer as Good', async ({ page }) => {
	await reachEnglishCards(page);
	await page.getByRole('checkbox', { name: 'Typed' }).check();
	await page.getByLabel('Answer').fill('Brod');
	await page.getByRole('button', { name: 'Check' }).click();
	await page.getByRole('button', { name: 'I was right' }).click();

	await page.getByRole('checkbox', { name: 'Typed' }).uncheck();
	for (let i = 0; i < 3; i++) {
		await page.getByRole('button', { name: 'Reveal' }).click();
		await page.getByRole('button', { name: 'Easy' }).click();
	}

	await expect(page.getByTestId('reviewed')).toHaveText('7 reviewed');
	await expect(page.getByTestId('grade-counts')).toContainText('Again 0, Hard 0, Good 1, Easy 6');
});

test('a near-miss typed answer marks the differing characters on both sides', async ({ page }) => {
	await reachEnglishCards(page);
	await page.getByRole('checkbox', { name: 'Typed' }).check();

	await page.getByLabel('Answer').fill('Brod');
	await page.getByRole('button', { name: 'Check' }).click();

	await expect(page.getByTestId('typed').locator('.miss')).toHaveText(['d']);
	await expect(page.getByTestId('expected').locator('.miss')).toHaveText(['das ', 't']);
	await expect(page.getByTestId('feedback')).toHaveText(
		'Wrong, but nearly. You wrote Brod. Expected das Brot'
	);
	await expect(page.getByRole('button', { name: 'I was right' })).toBeVisible();
});

test('an empty typed answer says nothing was written', async ({ page }) => {
	await reachEnglishCards(page);
	await page.getByRole('checkbox', { name: 'Typed' }).check();

	await page.getByRole('button', { name: 'Check' }).click();

	await expect(page.getByTestId('feedback')).toHaveText(
		'Wrong. You wrote nothing. Expected das Brot'
	);
});

test('a suspended card leaves the queue and can be unsuspended', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');
	await page.getByRole('button', { name: 'Suspend' }).click();
	await expect(page.getByTestId('front')).toHaveText('die Milch');

	await page.reload();
	await expect(page.getByTestId('front')).toHaveText('die Milch');

	await page.goto('/flashcards/a1-food');
	await expect(page.getByRole('heading', { name: 'Suspended' })).toBeVisible();
	await expect(page.getByRole('listitem')).toHaveText(/das Brot/);

	await page.getByRole('button', { name: 'Unsuspend' }).click();
	await expect(page.getByRole('heading', { name: 'Suspended' })).toHaveCount(0);

	await page.getByRole('link', { name: 'Study' }).click();
	await expect(page.getByTestId('front')).toHaveText('das Brot');
});

test('Suspend sits below the other controls and says what it does', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');
	const suspend = page.getByRole('button', { name: 'Suspend' });
	const reveal = page.getByRole('button', { name: 'Reveal' });
	const note =
		"Takes only this card out of study and review, not the word's other cards. Unsuspend it on its deck page.";

	await expect(suspend).toHaveAccessibleDescription(note);
	await expect(page.getByText(note)).toBeVisible();
	const bottom = async (target: Locator) => {
		const box = (await target.boundingBox())!;
		return box.y + box.height;
	};
	expect((await suspend.boundingBox())!.y).toBeGreaterThanOrEqual(await bottom(reveal));

	for (let card = 0; card < 3; card++) {
		await reveal.click();
		await page.getByRole('button', { name: 'Easy' }).click();
	}
	await expect(page.getByTestId('front')).toHaveText('bread');
	const typed = page.getByRole('checkbox', { name: 'Typed' });
	expect((await suspend.boundingBox())!.y).toBeGreaterThanOrEqual(await bottom(typed));
});

test('each grade says what it means', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');
	await page.getByRole('button', { name: 'Reveal' }).click();
	const grades = page.getByRole('group', { name: 'Grade' }).getByRole('button');

	await expect(grades).toHaveCount(4);
	const names = ['Again Forgot', 'Hard Struggled', 'Good Knew it', 'Easy No effort'];
	for (const [i, name] of names.entries()) {
		await expect(grades.nth(i)).toHaveAccessibleName(name);
	}
});

test('suspending the last card finishes the session', async ({ page }) => {
	await suspendAllButOne(page);
	await page.goto('/flashcards/a1-food/study');
	await expect(page.getByTestId('front')).toHaveText('to drink');

	await page.getByRole('button', { name: 'Suspend' }).click();

	await expect(page.getByRole('heading', { name: 'Session complete' })).toBeVisible();
	await expect(page.getByTestId('reviewed')).toHaveText('0 reviewed');
	await expect(page.getByText('Nothing to study')).toHaveCount(0);
});

test('knowing every word finishes the session', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');
	const front = page.getByTestId('front');
	for (const word of ['das Brot', 'die Milch', 'trinken']) {
		await expect(front).toHaveText(word);
		await page.getByRole('button', { name: 'Reveal' }).click();
		await page.getByRole('button', { name: 'I know this' }).click();
	}

	await expect(page.getByRole('heading', { name: 'Session complete' })).toBeVisible();
	await expect(page.getByTestId('reviewed')).toHaveText('0 reviewed');
});

test('Unsuspend moves focus to a neighbouring card, then to Study', async ({ page }) => {
	await importRecords(page, [
		suspendedCard('e2e-brot', 'de-en'),
		suspendedCard('e2e-milch', 'de-en'),
		suspendedCard('e2e-trinken', 'de-en')
	]);
	await page.goto('/flashcards/a1-food');
	const unsuspendOf = (word: string) =>
		page.getByRole('listitem').filter({ hasText: word }).getByRole('button');

	await unsuspendOf('Milch').focus();
	await page.keyboard.press('Enter');
	await expect(unsuspendOf('trinken')).toBeFocused();
	await expect(unsuspendOf('trinken')).toHaveAccessibleDescription('trinken');

	await page.keyboard.press('Enter');
	await expect(unsuspendOf('Brot')).toBeFocused();

	await page.keyboard.press('Enter');
	await expect(page.getByRole('link', { name: 'Study' })).toBeFocused();
});

test('a held Enter unsuspends one card', async ({ page }) => {
	await importRecords(page, [
		suspendedCard('e2e-brot', 'de-en'),
		suspendedCard('e2e-milch', 'de-en')
	]);
	await page.goto('/flashcards/a1-food');
	const buttons = page.getByRole('button', { name: 'Unsuspend' });
	await expect(buttons).toHaveCount(2);
	await page.evaluate(() => {
		Object.assign(window, { clicks: 0 });
		document.addEventListener('click', () => (window as unknown as { clicks: number }).clicks++);
	});

	await buttons.first().focus();
	await page.keyboard.down('Enter');
	await expect(buttons).toHaveCount(1);
	await expect(buttons).toBeFocused();
	await page.keyboard.down('Enter');

	expect(await page.evaluate(() => (window as unknown as { clicks: number }).clicks)).toBe(1);
});

test('a double click on Suspend suspends one card', async ({ page }) => {
	await page.clock.install({ time: new Date('2026-03-01T09:00:00Z') });
	await page.goto('/flashcards/a1-food/study');
	const front = page.getByTestId('front');
	await expect(front).toHaveText('das Brot');
	await page.clock.pauseAt(new Date('2026-03-01T10:00:00Z'));
	const suspend = page.getByRole('button', { name: 'Suspend' });
	await suspend.click();
	await expect(front).toHaveText('die Milch');
	await suspend.click();
	await page.clock.runFor(1000);
	await suspend.click();
	await expect(front).toHaveText('trinken');
	await page.clock.resume();
	await page.goto('/flashcards/a1-food');
	const suspended = page.getByRole('listitem').filter({ hasText: 'Unsuspend' });
	await expect(suspended).toHaveText([/Brot/, /Milch/]);
});

test('the gender drill marks the article and logs each first answer', async ({ page }) => {
	await page.goto('/flashcards/a1-food');
	await page.getByRole('link', { name: 'Gender drill' }).click();

	await expect(page.getByTestId('lemma')).toHaveText('Brot');
	await page.getByRole('button', { name: 'das', exact: true }).click();
	await expect(page.getByTestId('feedback')).toHaveText('Correct');
	await page.getByRole('button', { name: 'Next' }).click();

	await expect(page.getByTestId('lemma')).toHaveText('Milch');
	await page.getByRole('button', { name: 'der', exact: true }).click();
	await expect(page.getByTestId('feedback')).toHaveText('Wrong. You chose der. Expected die');
	await expect.poll(() => reviewLogCount(page)).toBe(2);
	expect(await lastReview(page)).toMatchObject({ key: 'gender:e2e-milch', grade: 'again' });

	await page.getByRole('button', { name: 'Next' }).click();
	await page.getByRole('button', { name: 'die', exact: true }).click();
	await page.getByRole('button', { name: 'Next' }).click();
	await expect(page.getByRole('heading', { name: 'Drill complete' })).toBeVisible();
	expect(await reviewLogCount(page)).toBe(2);

	await page.goto('/settings');
	await expect(page.getByTestId('export-reminder')).toBeVisible();
});

test('a double press on an article is logged once', async ({ page }) => {
	await page.goto('/flashcards/a1-food/gender');
	await expect(page.getByTestId('lemma')).toHaveText('Brot');
	await clickTwice(page.getByRole('button', { name: 'das', exact: true }));
	await page.getByRole('button', { name: 'Next' }).click();
	await page.getByRole('button', { name: 'die', exact: true }).click();

	await expect.poll(() => reviewLogCount(page)).toBe(2);
});

test('a drill answer that cannot be saved is reported and not replaced by its repeat', async ({
	page
}) => {
	await page.goto('/flashcards/a1-food/gender');
	await expect(page.getByTestId('lemma')).toHaveText('Brot');
	await breakStorage(page, 'add');

	await page.getByRole('button', { name: 'der', exact: true }).click();
	await expect(page.getByRole('alert')).toContainText('Progress storage is unavailable');
	await page.getByRole('button', { name: 'Next' }).click();
	await expect(page.getByTestId('lemma')).toHaveText('Milch');

	await repairStorage(page);
	await page.getByRole('button', { name: 'die', exact: true }).click();
	await expect(page.getByRole('alert')).toHaveCount(0);
	await page.getByRole('button', { name: 'Next' }).click();
	await page.getByRole('button', { name: 'das', exact: true }).click();
	await page.getByRole('button', { name: 'Next' }).click();

	await expect(page.getByRole('heading', { name: 'Drill complete' })).toBeVisible();
	expect(await reviewLogCount(page)).toBe(1);
});

test('the gender drill starts with the nouns missed last time', async ({ page }) => {
	await page.goto('/flashcards/a1-food/gender');
	await page.getByRole('button', { name: 'das', exact: true }).click();
	await page.getByRole('button', { name: 'Next' }).click();
	await expect(page.getByTestId('lemma')).toHaveText('Milch');
	await page.getByRole('button', { name: 'der', exact: true }).click();
	await expect.poll(() => reviewLogCount(page)).toBe(2);

	await page.reload();

	await expect(page.getByTestId('lemma')).toHaveText('Milch');
});

test('a drill whose log cannot be read runs in deck order and says so', async ({ page }) => {
	await page.addInitScript(() => {
		IDBObjectStore.prototype.getAll = () => {
			throw new DOMException('Read refused', 'UnknownError');
		};
	});
	await page.goto('/flashcards/a1-food/gender');

	await expect(page.getByTestId('lemma')).toHaveText('Brot');
	await expect(page.getByRole('alert')).toContainText('Progress storage is unavailable');
	await page.getByRole('button', { name: 'das', exact: true }).click();
	await expect(page.getByTestId('feedback')).toHaveText('Correct');
});

test('the gender drill points out the ending after each answer', async ({ page }) => {
	const pattern = page.getByRole('status').getByText('Nouns ending in -ung are usually die');
	await page.goto('/flashcards/b1-endings/gender');
	await expect(page.getByTestId('lemma')).toHaveText('Zeitung');
	await expect(pattern).toHaveCount(0);

	await page.getByRole('button', { name: 'der', exact: true }).click();
	await expect(pattern).toBeVisible();
	await expect(page.getByTestId('feedback')).toHaveText('Wrong. You chose der. Expected die');

	await page.getByRole('button', { name: 'Next' }).click();
	await expect(page.getByTestId('lemma')).toHaveText('Zeitung');
	await expect(pattern).toHaveCount(0);

	await page.getByRole('button', { name: 'die', exact: true }).click();
	await expect(pattern).toBeVisible();
});

test('the gender drill brings a missed noun round again', async ({ page }) => {
	await page.goto('/flashcards/a1-food/gender');
	await page.getByRole('button', { name: 'der', exact: true }).click();
	await page.getByRole('button', { name: 'Next' }).click();
	await expect(page.getByTestId('lemma')).toHaveText('Milch');
	await page.getByRole('button', { name: 'die', exact: true }).click();
	await page.getByRole('button', { name: 'Next' }).click();

	await expect(page.getByTestId('lemma')).toHaveText('Brot');
	await page.getByRole('button', { name: 'das', exact: true }).click();
	await page.getByRole('button', { name: 'Next' }).click();

	await expect(page.getByRole('heading', { name: 'Drill complete' })).toBeVisible();
});

test('the gender outcome is announced through a status region that is there before it', async ({
	page
}) => {
	await page.goto('/flashcards/a1-food/gender');
	const status = page.getByRole('status');
	await expect(page.getByTestId('lemma')).toHaveText('Brot');
	await expect(status).toHaveText('');

	await page.getByRole('button', { name: 'das', exact: true }).click();

	await expect(status).toHaveText('Correct');
});

test('without a level the deck browser points to settings', async ({ page }) => {
	await page.goto('/flashcards');

	await page.getByRole('link', { name: 'Settings' }).click();

	await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
});

test.describe('asking for more cards', () => {
	test.use({ timezoneId: 'UTC' });

	test('offers more once the day’s limit is used, and keeps them after a reload', async ({
		page
	}) => {
		await useUpAllowance(page, { kind: 'card', count: 10 });
		await page.goto('/flashcards/a1-food/study');
		await expect(page.getByText('Nothing to study')).toBeVisible();

		await page.getByRole('button', { name: 'Study more (up to 10)' }).click();

		await expect(page.getByTestId('front')).toBeVisible();
		await page.reload();
		await expect(page.getByTestId('front')).toBeVisible();
	});

	test('the button goes once every card has been offered', async ({ page }) => {
		await useUpAllowance(page, { kind: 'card', count: 10 });
		await page.goto('/flashcards/a1-food/study');
		await page.getByRole('button', { name: 'Study more (up to 10)' }).click();

		for (let i = 0; i < 6; i++) {
			await page.getByRole('button', { name: 'Reveal' }).click();
			await page.getByRole('button', { name: 'Easy' }).click();
		}

		await expect(page.getByTestId('reviewed')).toHaveText('6 reviewed');
		await expect(page.getByRole('button', { name: /more/ })).toHaveCount(0);
	});
});

/** The definition line that belongs to the German sentence with this test id. */
const definitionUnder = (page: Page, testId: string) =>
	page.locator(`[data-testid="${testId}"] + [data-testid="definition"]`);

test('a word of the example shows its definition, and hides it on a second click', async ({
	page
}) => {
	await page.goto('/flashcards/a1-food/study');
	await page.getByRole('button', { name: 'Reveal' }).click();
	const word = page.getByTestId('example-de').getByRole('button', { name: 'Brot' });

	await word.click();

	await expect(definitionUnder(page, 'example-de')).toHaveText('das Brot: bread');
	await word.click();
	await expect(definitionUnder(page, 'example-de')).toHaveText('');
});

test('the German side of a card and its plural can be looked up once revealed', async ({
	page
}) => {
	await page.goto('/flashcards/a1-food/study');
	const front = page.getByTestId('front');
	const reveal = page.getByRole('button', { name: 'Reveal' });
	await expect(front).toHaveText('das Brot');
	await expect(front.getByRole('button')).toHaveCount(0);

	await reveal.click();
	await front.getByRole('button', { name: 'Brot' }).click();
	await expect(definitionUnder(page, 'front')).toHaveText('das Brot: bread');
	await page.getByTestId('plural').getByRole('button', { name: 'Brote' }).click();
	await expect(definitionUnder(page, 'plural')).toHaveText('das Brot (plural): bread');

	for (const next of ['die Milch', 'trinken', 'bread']) {
		await page.getByRole('button', { name: 'Easy' }).click();
		await expect(front).toHaveText(next);
		if (next !== 'bread') await reveal.click();
	}
	await expect(front.getByRole('button')).toHaveCount(0);
	await reveal.click();
	await page.getByTestId('back').getByRole('button', { name: 'Brot' }).click();
	await expect(definitionUnder(page, 'back')).toHaveText('das Brot: bread');
});

test('an open definition closes when the same card comes straight back', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');
	const front = page.getByTestId('front');
	const reveal = page.getByRole('button', { name: 'Reveal' });
	await reveal.click();
	await page.getByRole('button', { name: 'Again' }).click();
	for (const left of ['6 cards left', '5 cards left', '4 cards left', '3 cards left']) {
		await expect(page.getByTestId('progress')).toHaveText(left);
		await reveal.click();
		await page.getByRole('button', { name: 'Easy' }).click();
	}
	await expect(page.getByTestId('progress')).toHaveText('2 cards left');
	await reveal.click();
	await page.getByRole('button', { name: 'Easy' }).click();
	await expect(page.getByTestId('progress')).toHaveText('1 card left');
	await expect(front).toHaveText('das Brot');
	await reveal.click();
	await front.getByRole('button', { name: 'Brot' }).click();
	await expect(definitionUnder(page, 'front')).toHaveText('das Brot: bread');

	await page.getByRole('button', { name: 'Good' }).click();

	await expect(reveal).toBeVisible();
	await expect(front).toHaveText('das Brot');
	await expect(definitionUnder(page, 'front')).toHaveText('');
});

test('the gender drill noun can be looked up only once answered', async ({ page }) => {
	await page.goto('/flashcards/a1-food/gender');
	const lemma = page.getByTestId('lemma');
	await expect(lemma).toHaveText('Brot');
	await expect(lemma.getByRole('button')).toHaveCount(0);

	await page.getByRole('button', { name: 'das', exact: true }).click();
	await lemma.getByRole('button', { name: 'Brot' }).click();

	await expect(definitionUnder(page, 'lemma')).toHaveText('das Brot: bread');
	await page.getByRole('button', { name: 'Next' }).click();
	await expect(definitionUnder(page, 'lemma')).toHaveText('');
});

test('a double-click on a grade saves one review', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');
	await page.getByRole('button', { name: 'Reveal' }).click();

	await clickTwice(page.getByRole('button', { name: 'Good' }));

	await expect(page.getByTestId('front')).toHaveText('die Milch');
	await page.getByRole('button', { name: 'Reveal' }).click();
	await page.getByRole('button', { name: 'Easy' }).click();
	await expect(page.getByTestId('front')).toHaveText('trinken');
	expect(await reviewLogCount(page)).toBe(2);
});

test('a double-click on Check saves one review', async ({ page }) => {
	await reachEnglishCards(page);
	await page.getByRole('checkbox', { name: 'Typed' }).check();
	await page.getByLabel('Answer').fill('Brot');

	await clickTwice(page.getByRole('button', { name: 'Check' }));

	await page.getByRole('button', { name: 'Next' }).click();
	await expect(page.getByTestId('front')).toHaveText('milk');
	await page.getByRole('checkbox', { name: 'Typed' }).uncheck();
	await page.getByRole('button', { name: 'Reveal' }).click();
	await page.getByRole('button', { name: 'Easy' }).click();
	await expect(page.getByTestId('front')).toHaveText('to drink');
	expect(await reviewLogCount(page)).toBe(5);
});

test('a word the learner knows leaves the session in both directions', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');

	await page.getByRole('button', { name: 'Reveal' }).click();
	await page.getByRole('button', { name: 'I know this' }).click();

	await expect(page.getByTestId('front')).toHaveText('die Milch');
	await expect(page.getByTestId('progress')).toHaveText('4 cards left');
	await page.reload();
	await expect(page.getByTestId('front')).toHaveText('die Milch');
	await expect(page.getByTestId('progress')).toHaveText('4 cards left');
});

test.describe('with one new card left today', () => {
	test.use({ timezoneId: 'UTC' });

	test('a known word is replaced by the next one, without using the limit', async ({ page }) => {
		await useUpAllowance(page, { kind: 'card', count: 9 });
		await page.goto('/flashcards/a1-food/study');
		await expect(page.getByTestId('front')).toHaveText('das Brot');
		await expect(page.getByTestId('progress')).toHaveText('1 card left');

		await page.getByRole('button', { name: 'Reveal' }).click();
		await page.getByRole('button', { name: 'I know this' }).click();

		await expect(page.getByTestId('front')).toHaveText('die Milch');
		await expect(page.getByTestId('progress')).toHaveText('1 card left');
	});
});

test('a card graded Again comes back without “I know this”', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');
	await page.getByRole('button', { name: 'Reveal' }).click();
	await page.getByRole('button', { name: 'Again' }).click();
	for (let i = 0; i < 5; i++) {
		await page.getByRole('button', { name: 'Reveal' }).click();
		await page.getByRole('button', { name: 'Easy' }).click();
	}
	await expect(page.getByTestId('front')).toHaveText('das Brot');

	await page.getByRole('button', { name: 'Reveal' }).click();

	await expect(page.getByRole('button', { name: 'Good' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'I know this' })).toHaveCount(0);
});

test('a typed card does not offer “I know this”', async ({ page }) => {
	await reachEnglishCards(page);
	await page.getByRole('checkbox', { name: 'Typed' }).check();
	await expect(page.getByLabel('Answer')).toBeVisible();
	await expect(page.getByRole('button', { name: 'I know this' })).toHaveCount(0);

	await page.getByLabel('Answer').fill('Milch');
	await page.getByRole('button', { name: 'Check' }).click();

	await expect(page.getByTestId('feedback')).toBeVisible();
	await expect(page.getByRole('button', { name: 'I know this' })).toHaveCount(0);
});

test('a card limit of 0 offers no new cards until more are asked for', async ({ page }) => {
	await importLimits(page, { cards: 0, points: 0 });

	await page.goto('/flashcards/a1-food/study');

	await expect(page.getByText('Nothing to study')).toBeVisible();
	await page.getByRole('button', { name: 'Study more (up to 10)' }).click();
	await expect(page.getByTestId('front')).toBeVisible();
});

test('a suspended forms card is told apart from the verb itself', async ({ page }) => {
	await page.goto('/flashcards/b1-verbs/study');
	for (let card = 0; card < 2; card++) {
		await page.getByRole('button', { name: 'Reveal' }).click();
		await page.getByRole('button', { name: 'Easy' }).click();
	}
	await expect(page.getByTestId('cue')).toBeVisible();
	await page.getByRole('button', { name: 'Suspend' }).click();
	await expect(page.getByTestId('reviewed')).toBeVisible();

	await page.goto('/flashcards/b1-verbs');

	await expect(page.getByRole('listitem')).toHaveText(/^gehen \(verb forms\)/);
});

test('a grade that cannot be saved keeps the card, and can be given again', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');
	await expect(page.getByTestId('front')).toHaveText('das Brot');
	await page.getByRole('button', { name: 'Reveal' }).click();
	await breakStorage(page, 'put');

	await page.getByRole('button', { name: 'Good' }).click();

	await expect(page.getByRole('alert')).toHaveText('Not saved, try again: Quota exceeded');
	await expect(page.getByTestId('front')).toHaveText('das Brot');
	await repairStorage(page);
	await page.getByRole('button', { name: 'Good' }).click();

	await expect(page.getByTestId('front')).not.toHaveText('das Brot');
	await expect(page.getByRole('alert')).toHaveCount(0);
});

test.describe('asking for more when the grant cannot be saved', () => {
	test.use({ timezoneId: 'UTC' });

	test('keeps the button, focused, to be pressed again', async ({ page }) => {
		await useUpAllowance(page, { kind: 'card', count: 10 });
		await page.goto('/flashcards/a1-food/study');
		const more = page.getByRole('button', { name: 'Study more (up to 10)' });
		await expect(more).toBeVisible();
		await breakStorage(page, 'put');

		await more.focus();
		await page.keyboard.press('Enter');

		await expect(page.getByRole('alert')).toHaveText('Not saved, try again: Quota exceeded');
		await expect(more).toBeFocused();
		await repairStorage(page);
		await page.keyboard.press('Enter');

		await expect(page.getByTestId('front')).toBeVisible();
		await expect(page.getByRole('alert')).toHaveCount(0);
	});

	test('gives the button focus again after a slow failure', async ({ page }) => {
		await useUpAllowance(page, { kind: 'card', count: 10 });
		await page.goto('/flashcards/a1-food/study');
		const more = page.getByRole('button', { name: 'Study more (up to 10)' });
		await expect(more).toBeVisible();
		await breakStorage(page, 'put');
		await holdSettings(page);

		await more.focus();
		await page.keyboard.press('Enter');
		// Only a button that was left disabled long enough to lose focus proves anything.
		await expect(more).toBeDisabled();
		await expect(more).not.toBeFocused();
		await releaseSettings(page);

		await expect(page.getByRole('alert')).toBeVisible();
		await expect(more).toBeFocused();
	});
});

test('a Suspend that cannot be saved can be pressed again at once', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');
	await expect(page.getByTestId('front')).toHaveText('das Brot');
	const suspend = page.getByRole('button', { name: 'Suspend' });
	await breakStorage(page, 'put');

	await suspend.click();

	await expect(page.getByRole('alert')).toHaveText('Not saved, try again: Quota exceeded');
	await repairStorage(page);
	await suspend.click();

	await expect(page.getByTestId('front')).not.toHaveText('das Brot');
	await expect(page.getByRole('alert')).toHaveCount(0);
});
