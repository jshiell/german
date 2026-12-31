import { expect, test, type Locator, type Page } from '@playwright/test';
import {
	breakStorage,
	repairStorage,
	gradeCards,
	holdSettings,
	importLimits,
	importMisses,
	importRecords,
	makeCardsDue,
	releaseSettings,
	scheduledBrot,
	SEED_TIME,
	suspendedCard,
	useUpAllowance,
	reviewLogCount
} from './seed.ts';

test('home page links to the settings page', async ({ page }) => {
	await page.goto('/');

	await page.getByRole('link', { name: 'Settings' }).click();

	await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
});

test('home page links to the flashcards', async ({ page }) => {
	await page.goto('/');

	await page.getByRole('link', { name: 'Flashcards' }).click();

	await expect(page.getByRole('heading', { level: 1, name: 'Flashcards' })).toBeVisible();
});

test('home page links to the grammar browser', async ({ page }) => {
	await page.goto('/');

	await page.getByRole('link', { name: 'Grammar' }).click();

	await expect(page.getByRole('heading', { level: 1, name: 'Grammar' })).toBeVisible();
});

test('home page links to the search', async ({ page }) => {
	await page.goto('/');

	await page.getByRole('link', { name: 'Search' }).click();

	await expect(page.getByRole('heading', { level: 1, name: 'Search' })).toBeVisible();
});

test('the home page has no link back to itself', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByTestId('dashboard')).toBeVisible();

	await expect(page.getByRole('link', { name: 'Back to home' })).toHaveCount(0);
});

test('home page shows the title and the four levels', async ({ page }) => {
	await page.goto('/');

	await expect(page.getByRole('heading', { level: 1, name: 'German Review' })).toBeVisible();
	await expect(page.getByRole('listitem')).toHaveText(['A1', 'A2', 'B1', 'B2']);
});

test.describe('the level list', () => {
	test('marks only the stored level', async ({ page }) => {
		await chooseLevel(page, 'A2');
		await page.goto('/');
		await expect(page.getByTestId('dashboard')).toBeVisible();

		await expectPressed(page, 'A2');
	});

	test('marks nothing when no level is stored', async ({ page }) => {
		await page.goto('/');
		await expect(page.getByTestId('dashboard')).toBeVisible();

		await expectPressed(page, null);
	});

	test('chooses a level with a press, and keeps it', async ({ page }) => {
		await page.goto('/');
		await expect(page.getByTestId('dashboard')).toBeVisible();

		await levelButton(page, 'A2').click();

		await expect(page.getByTestId('flashcards-progress')).toBeVisible();
		await expect(page.getByTestId('grammar-progress')).toBeVisible();
		await expectPressed(page, 'A2');

		await page.reload();
		await expect(page.getByTestId('flashcards-progress')).toBeVisible();
		await expectPressed(page, 'A2');
	});
});

test('the level buttons are disabled when storage cannot be read', async ({ page }) => {
	await page.addInitScript(() => {
		IDBObjectStore.prototype.get = () => {
			throw new DOMException('Quota exceeded', 'QuotaExceededError');
		};
	});
	await page.goto('/');
	await expect(page.getByRole('alert')).toHaveText(
		'Progress storage is unavailable: Quota exceeded'
	);

	for (const level of ['A1', 'A2', 'B1', 'B2']) {
		await expect(levelButton(page, level)).toBeDisabled();
	}
	await expect(page.getByText('Pick your level above')).toHaveCount(0);
	// It looks disabled too, not only is.
	const greyed = await page.evaluate(() => {
		const probe = document.body.appendChild(document.createElement('div'));
		probe.style.background = 'var(--border)';
		return getComputedStyle(probe).backgroundColor;
	});
	await expect(levelButton(page, 'A1')).toHaveCSS('background-color', greyed);
});

test('a failed level save on home is shown and the stored level stays pressed', async ({
	page
}) => {
	await chooseLevel(page, 'A2');
	await page.goto('/');
	await expectPressed(page, 'A2');
	await breakStorage(page, 'put');

	await levelButton(page, 'B1').click();

	await expect(page.getByRole('alert')).toHaveText('Level not saved: Quota exceeded');
	await expectPressed(page, 'A2');

	// Pressing the stored level saves nothing, but takes the message away.
	await levelButton(page, 'A2').click();
	await expect(page.getByRole('alert')).toHaveCount(0);
	await levelButton(page, 'B1').click();
	await expect(page.getByRole('alert')).toHaveText('Level not saved: Quota exceeded');

	await repairStorage(page);
	await levelButton(page, 'B1').click();

	await expectPressed(page, 'B1');
	await expect(page.getByRole('alert')).toHaveCount(0);
});

test('a level save on home that works clears an earlier failure', async ({ page }) => {
	await chooseLevel(page, 'A1');
	await page.goto('/');
	await expectPressed(page, 'A1');
	await page.evaluate(() => {
		const put = IDBObjectStore.prototype.put;
		IDBObjectStore.prototype.put = function (value, key) {
			if (key === 'level' && value === 'A2') {
				throw new DOMException('Quota exceeded', 'QuotaExceededError');
			}
			return put.call(this, value, key);
		};
	});

	// Both in one task, so that the second is pressed before the first has failed.
	await page.getByRole('list', { name: 'Your level' }).evaluate((list) => {
		const buttons = [...list.querySelectorAll('button')];
		for (const level of ['A2', 'B1']) {
			buttons.find((button) => button.textContent === level)!.click();
		}
	});

	await expectPressed(page, 'B1');
	await expect(page.getByRole('alert')).toHaveCount(0);
});

test('pressing the chosen level again saves nothing', async ({ page }) => {
	await chooseLevel(page, 'A2');
	await page.goto('/');
	await expectPressed(page, 'A2');
	await page.evaluate(() => {
		const put = IDBObjectStore.prototype.put;
		const saved: unknown[] = [];
		Object.assign(window, { savedLevels: saved });
		IDBObjectStore.prototype.put = function (value, key) {
			if (key === 'level') saved.push(value);
			return put.call(this, value, key);
		};
	});

	await levelButton(page, 'A2').click();
	// Saves happen in the order of the presses, so once B1 shows, an A2 save would have too.
	await levelButton(page, 'B1').click();
	await expectPressed(page, 'B1');

	expect(
		await page.evaluate(() => (window as unknown as { savedLevels: unknown }).savedLevels)
	).toEqual(['B1']);
});

test('the last of two quick presses wins, even back to the stored level', async ({ page }) => {
	await chooseLevel(page, 'A1');
	await page.goto('/');
	await expectPressed(page, 'A1');

	// Both in one task, so that the second lands before the first is saved.
	await page.getByRole('list', { name: 'Your level' }).evaluate((list) => {
		const buttons = [...list.querySelectorAll('button')];
		for (const level of ['A2', 'A1']) {
			buttons.find((button) => button.textContent === level)!.click();
		}
	});

	await expectPressed(page, 'A1');
	await page.reload();
	await expectPressed(page, 'A1');
});

test('choosing a level on home asks to keep the data', async ({ page }) => {
	await page.addInitScript(() => {
		const asked = { times: 0 };
		Object.assign(window, { asked });
		navigator.storage.persisted = async () => false;
		navigator.storage.persist = async () => {
			asked.times++;
			return true;
		};
	});
	const asked = () =>
		page.evaluate(() => (window as unknown as { asked: { times: number } }).asked.times);
	await page.goto('/');
	await expect(page.getByTestId('dashboard')).toBeVisible();
	expect(await asked()).toBe(0);

	await levelButton(page, 'A2').click();

	await expect.poll(asked).toBe(1);

	await breakStorage(page, 'put');
	await levelButton(page, 'B1').click();
	await expect(page.getByRole('alert')).toContainText('Level not saved');
	expect(await asked()).toBe(1);
});

function levelButton(page: Page, level: string) {
	return page.getByRole('list', { name: 'Your level' }).getByRole('button', { name: level });
}

async function expectPressed(page: Page, pressed: string | null) {
	for (const level of ['A1', 'A2', 'B1', 'B2']) {
		await expect(levelButton(page, level)).toHaveAttribute('aria-pressed', `${level === pressed}`);
	}
}

const DAY = 24 * 60 * 60 * 1000;

async function reviewHaben(page: Page) {
	await page.goto('/grammar/e2e-haben/practice');
	await page.getByLabel('Answer').fill('habe');
	await page.getByRole('button', { name: 'Check' }).click();
	await expect(page.getByTestId('feedback')).toHaveText('Correct');
}

async function chooseLevel(page: Page, level: string) {
	await page.goto('/settings');
	await page.getByRole('group', { name: 'Level' }).getByRole('radio', { name: level }).check();
	await expect(page.getByText('Level saved')).toBeVisible();
}

test.describe('progress and what to study', () => {
	test('shows started against total and links to the next study', async ({ page }) => {
		await chooseLevel(page, 'A1');
		await page.goto('/');

		await expect(page.getByTestId('dashboard')).toBeVisible();
		await expect(page.getByTestId('flashcards-progress')).toHaveText(
			'Flashcards: 0 of 6 cards started, 0 learned, 6 to study'
		);
		await expect(page.getByTestId('grammar-progress')).toHaveText(
			'Grammar: 0 of 2 points started, 0 learned, 2 to study'
		);
		const study = page.getByRole('link', { name: 'Study 6 cards in food' });
		await expect(study).toHaveText('Study 6 cards in Food');
		await expect(study).toHaveAttribute('href', '/flashcards/a1-food/study');
		await expect(page.getByRole('link', { name: 'Practise 2 points' })).toHaveAttribute(
			'href',
			'/grammar/practice'
		);
	});

	test.describe('in UTC', () => {
		test.use({ timezoneId: 'UTC' });

		test('a point answered right leaves the count and counts as started', async ({ page }) => {
			await page.clock.setFixedTime(new Date(SEED_TIME));
			await chooseLevel(page, 'A1');
			await reviewHaben(page);
			await page.goto('/');

			// One right answer brings the point back the same day, so it is still to study.
			await expect(page.getByTestId('grammar-progress')).toHaveText(
				'Grammar: 1 of 2 points started, 0 learned, 2 to study'
			);
			await expect(page.getByRole('link', { name: 'Practise 2 points' })).toBeVisible();

			// A second right answer moves it to a later day.
			await reviewHaben(page);
			await page.goto('/');

			await expect(page.getByTestId('grammar-progress')).toHaveText(
				'Grammar: 1 of 2 points started, 0 learned, 1 to study'
			);
			await expect(page.getByRole('link', { name: 'Practise 1 point' })).toBeVisible();
		});
	});

	test('counts no new items when both daily limits are 0', async ({ page }) => {
		await importLimits(page, { cards: 0, points: 0 });
		await page.goto('/');

		await expect(page.getByTestId('flashcards-progress')).toHaveText(
			'Flashcards: 0 of 6 cards started, 0 learned, 0 to study'
		);
		await expect(page.getByTestId('grammar-progress')).toHaveText(
			'Grammar: 0 of 2 points started, 0 learned, 0 to study'
		);
		await expect(page.getByText('Nothing to study')).toBeVisible();
		await expect(page.getByText('Nothing to practise')).toBeVisible();
	});
});

test('shows how many cards are learned', async ({ page }) => {
	await page.clock.setFixedTime(new Date(SEED_TIME));
	await importRecords(page, [scheduledBrot(21, '2026-06-22T12:00:00.000Z')], { level: 'A1' });
	await page.goto('/');

	await expect(page.getByTestId('flashcards-progress')).toHaveText(
		'Flashcards: 1 of 6 cards started, 1 learned, 5 to study'
	);
});

test('without a chosen level the home page shows the streak and asks for a level', async ({
	page
}) => {
	await page.goto('/');

	await expect(page.getByTestId('dashboard')).toBeVisible();
	await expect(page.getByTestId('streak')).toHaveText('Streak: 0 days');
	const start = page.getByText(
		'Pick your level above to start. You then get German flashcards and grammar practice to do each day.'
	);
	await expect(start).toBeVisible();
	const top = async (target: Locator) => (await target.boundingBox())!.y;
	expect(await top(start)).toBeLessThan(await top(page.getByTestId('streak')));
	await expect(page.getByTestId('flashcards-progress')).toHaveCount(0);
	await expect(page.getByTestId('grammar-progress')).toHaveCount(0);
	await expect(page.getByRole('link', { name: /^(Study|Practise)/ })).toHaveCount(0);
	await expect(page.getByRole('link', { name: 'Settings' })).toHaveCount(1);
});

test('offers no grammar practice once every point has graduated', async ({ page }) => {
	await chooseLevel(page, 'A1');
	await page.goto('/grammar/practice');
	const typedAnswers: [sentence: string, answer: string][] = [
		['Ich ___ Hunger.', 'habe'],
		['Ich ___ müde.', 'bin'],
		['Ich ___ Hunger.', 'habe']
	];
	for (const [index, [sentence, answer]] of typedAnswers.entries()) {
		// The first two are each a new point, introduced before it is asked about.
		if (index < 2) await page.getByRole('button', { name: 'Start' }).click();
		await expect(page.getByTestId('sentence')).toHaveText(sentence);
		await page.getByLabel('Answer').fill(answer);
		await page.getByRole('button', { name: 'Check' }).click();
		await expect(page.getByTestId('feedback')).toHaveText('Correct');
		await page.getByRole('button', { name: 'Next' }).click();
	}
	await page.getByRole('group', { name: 'Options' }).getByRole('button', { name: 'bist' }).click();
	await expect(page.getByTestId('feedback')).toHaveText('Correct');
	await page.getByRole('button', { name: 'Next' }).click();
	await expect(page.getByTestId('reviewed')).toHaveText('4 reviewed');

	await page.goto('/');

	await expect(page.getByRole('link', { name: 'Study 6 cards' })).toBeVisible();
	await expect(page.getByTestId('grammar-progress')).toHaveText(
		'Grammar: 2 of 2 points started, 0 learned, 0 to study'
	);
	await expect(page.getByText('Nothing to practise')).toBeVisible();
	await expect(page.getByRole('link', { name: /Practise/ })).toHaveCount(0);
});

test.describe('the streak', () => {
	test.use({ timezoneId: 'Europe/Berlin' });

	test('counts consecutive days of review and resets after a missed day', async ({ page }) => {
		await page.clock.install({ time: new Date('2026-06-01T10:00:00Z') });
		await page.goto('/');
		await expect(page.getByTestId('dashboard')).toBeVisible();
		await expect(page.getByTestId('streak')).toHaveText('Streak: 0 days');

		await reviewHaben(page);
		await page.goto('/');
		await expect(page.getByTestId('streak')).toHaveText('Streak: 1 day');

		await page.clock.fastForward(DAY);
		await page.reload();
		await expect(page.getByTestId('streak')).toHaveText('Streak: 1 day');

		await reviewHaben(page);
		await page.goto('/');
		await expect(page.getByTestId('streak')).toHaveText('Streak: 2 days');

		await page.clock.fastForward(2 * DAY);
		await page.reload();
		await expect(page.getByTestId('dashboard')).toBeVisible();
		await expect(page.getByTestId('streak')).toHaveText('Streak: 0 days');
	});

	test('is brought up to date when the page comes back into view', async ({ page }) => {
		await page.clock.install({ time: new Date('2026-06-01T10:00:00Z') });
		await page.goto('/');
		await expect(page.getByTestId('dashboard')).toBeVisible();
		await reviewHaben(page);
		await page.goto('/');
		await expect(page.getByTestId('streak')).toHaveText('Streak: 1 day');

		await page.clock.setSystemTime(new Date('2026-06-03T10:00:00Z'));
		await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

		await expect(page.getByTestId('streak')).toHaveText('Streak: 0 days');
	});

	test('counts a day spent only on the gender drill', async ({ page }) => {
		await page.goto('/flashcards/a1-food/gender');
		await page.getByRole('button', { name: 'das', exact: true }).click();
		await expect.poll(() => reviewLogCount(page)).toBe(1);

		await page.goto('/');

		await expect(page.getByTestId('streak')).toHaveText('Streak: 1 day');
	});
});

test.describe('after asking for more cards', () => {
	test.use({ timezoneId: 'UTC' });

	test('the home counts include the extra allowance', async ({ page }) => {
		await useUpAllowance(page, { kind: 'card', count: 10 });
		await page.goto('/');
		await expect(page.getByTestId('flashcards-progress')).toHaveText(
			'Flashcards: 0 of 6 cards started, 0 learned, 0 to study'
		);
		await page.goto('/flashcards/a1-food/study');
		await page.getByRole('button', { name: 'Study more (up to 10)' }).click();
		await expect(page.getByTestId('front')).toBeVisible();

		await page.goto('/');

		await expect(page.getByTestId('flashcards-progress')).toHaveText(
			'Flashcards: 0 of 6 cards started, 0 learned, 6 to study'
		);
	});
});

test.describe('a saved card that cannot be read', () => {
	async function importCard(page: Page, overrides: object) {
		const record = {
			key: 'card:e2e-brot:de-en',
			kind: 'card',
			itemId: 'e2e-brot',
			direction: 'de-en',
			suspended: false,
			schedule: { nonsense: true },
			updatedAt: 1,
			...overrides
		};
		const data = {
			schemaVersion: 1,
			exportedAt: '2026-06-01T12:00:00Z',
			settings: { level: 'A1' },
			records: [record],
			reviewLog: []
		};
		await page.goto('/settings');
		await page.getByLabel('Import progress').setInputFiles({
			name: 'progress.json',
			mimeType: 'application/json',
			buffer: Buffer.from(JSON.stringify(data))
		});
		await expect(page.getByText('Progress imported')).toBeVisible();
		await page.goto('/');
		await expect(page.getByTestId('dashboard')).toBeVisible();
	}

	test('is reported and treated as new', async ({ page }) => {
		await importCard(page, {});

		await expect(
			page.getByText('1 saved item could not be read and was treated as new.')
		).toBeVisible();
		await expect(page.getByTestId('flashcards-progress')).toHaveText(
			'Flashcards: 0 of 6 cards started, 0 learned, 6 to study'
		);
	});

	test('is not reported for a suspended card that was never reviewed', async ({ page }) => {
		await importCard(page, { schedule: {}, suspended: true });

		await expect(page.getByText(/could not be read/)).toHaveCount(0);
	});
});

test('home offers a review of what is due at any level', async ({ page }) => {
	await makeCardsDue(page);
	await page.goto('/');

	await expect(page.getByRole('link', { name: 'Review 4 due' })).toHaveAttribute('href', '/review');
});

test('home offers a review when no level is stored', async ({ page }) => {
	await page.clock.install({ time: new Date(SEED_TIME) });
	await page.goto('/flashcards/a2-house/study');
	await gradeCards(page, 4);
	await expect(page.getByTestId('reviewed')).toHaveText('4 reviewed');
	await page.clock.fastForward(60 * DAY);

	await page.goto('/');
	await expect(page.getByTestId('dashboard')).toBeVisible();

	await expect(page.getByRole('link', { name: 'Review 4 due' })).toBeVisible();
});

test('home offers no review when nothing is due', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByTestId('dashboard')).toBeVisible();

	await expect(page.locator('a[href="/review"]')).toHaveCount(0);
});

test.describe('the weak spots link', () => {
	test.use({ timezoneId: 'UTC' });

	const KEYS = ['card:e2e-brot:de-en', 'point:e2e-haben'];

	test('counts the weak spots and leads to them, with no level chosen', async ({ page }) => {
		await importMisses(page, [...KEYS, ...KEYS]);
		await page.goto('/');

		await page.getByRole('link', { name: '2 weak spots' }).click();

		await expect(page).toHaveURL('/weak-spots');
	});

	test('is absent with nothing missed', async ({ page }) => {
		await page.goto('/');
		await expect(page.getByTestId('dashboard')).toBeVisible();

		await expect(page.getByRole('link', { name: /weak spot/ })).toHaveCount(0);
	});
});

test.describe('the forecast', () => {
	test.use({ timezoneId: 'UTC' });

	const table = (page: Page) => page.getByRole('table', { name: 'Coming up in the next 7 days' });

	test('lists the reviews of the next seven days, below the links', async ({ page }) => {
		await page.clock.install({ time: new Date(SEED_TIME) });
		await page.goto('/flashcards/a2-house/study');
		await gradeCards(page, 4);
		await expect(page.getByTestId('reviewed')).toHaveText('4 reviewed');
		await page.clock.fastForward(DAY);

		await page.goto('/');

		await expect(table(page).getByRole('row')).toHaveCount(7);
		await expect(
			table(page)
				.getByRole('row', { name: /Tue 9 Jun/ })
				.getByRole('cell')
		).toHaveText('4');
		await expect(
			page.getByRole('link', { name: 'Settings' }).locator('xpath=following::table')
		).toHaveCount(1);
	});

	test('counts what falls due later today as due now, not in the table', async ({ page }) => {
		await page.clock.setFixedTime(new Date(SEED_TIME));
		await importRecords(page, [scheduledBrot(1, '2026-06-01T18:00:00.000Z')]);

		await page.goto('/');

		await expect(page.getByRole('link', { name: 'Review 1 due' })).toBeVisible();
		await expect(page.getByRole('table')).toHaveCount(0);
	});

	test('says so when nothing more is coming, beside what is due now', async ({ page }) => {
		await makeCardsDue(page);
		await page.goto('/');

		await expect(page.getByRole('link', { name: 'Review 4 due' })).toBeVisible();
		await expect(page.getByText('Nothing more due in the next 7 days')).toBeVisible();
		await expect(page.getByRole('table')).toHaveCount(0);
	});

	test('says so with nothing stored', async ({ page }) => {
		await page.goto('/');

		await expect(page.getByText('Nothing more due in the next 7 days')).toBeVisible();
		await expect(page.getByRole('table')).toHaveCount(0);
	});
});

test.describe('studying more from home', () => {
	test.use({ timezoneId: 'UTC' });

	const moreButtons = (page: Page) => page.getByRole('button', { name: /more/ });

	test.beforeEach(async ({ page }) => {
		await page.clock.setFixedTime(new Date(SEED_TIME));
	});

	test('grants both kinds, and offers them as links that last a reload', async ({ page }) => {
		await importLimits(page, { cards: 0, points: 0 });
		await page.goto('/');

		await page.getByRole('button', { name: 'Study more (up to 10 cards and 5 points)' }).click();

		const study = page.getByRole('link', { name: 'Study 6 cards in food' });
		const practise = page.getByRole('link', { name: 'Practise 2 points' });
		await expect(study).toBeVisible();
		await expect(practise).toBeVisible();
		await expect(moreButtons(page)).toHaveCount(0);
		await page.reload();
		await expect(study).toBeVisible();
		await expect(practise).toBeVisible();
	});

	test('is not offered while a review is due', async ({ page }) => {
		const tisch = {
			...scheduledBrot(1, SEED_TIME),
			key: 'card:e2e-tisch:de-en',
			itemId: 'e2e-tisch'
		};
		await importRecords(page, [tisch], { level: 'A1', limits: { cards: 0, points: 0 } });
		await page.goto('/');

		await expect(page.getByRole('link', { name: 'Review 1 due' })).toBeVisible();
		await expect(moreButtons(page)).toHaveCount(0);
	});

	const suspendedFood = ['e2e-brot', 'e2e-milch', 'e2e-trinken'].flatMap((id) => [
		suspendedCard(id, 'de-en'),
		suspendedCard(id, 'en-de')
	]);
	const noneAllowed = { level: 'A1' as const, limits: { cards: 0, points: 0 } };

	test('names and grants only the kind that has more', async ({ page }) => {
		await importRecords(page, suspendedFood, noneAllowed);
		await page.goto('/');

		await page.getByRole('button', { name: 'Study more (up to 5 points)', exact: true }).click();

		await expect(page.getByRole('link', { name: 'Practise 2 points' })).toBeFocused();
		// A card grant made with it would show at a level that has new cards.
		await levelButton(page, 'A2').click();
		await expect(page.getByTestId('flashcards-progress')).toHaveText(
			'Flashcards: 0 of 4 cards started, 0 learned, 0 to study'
		);
	});

	test('is not offered when there is nothing more of either kind', async ({ page }) => {
		const points = ['e2e-haben', 'e2e-sein'].map((id) => ({
			key: `point:${id}`,
			kind: 'point',
			itemId: id,
			suspended: true,
			schedule: {},
			updatedAt: 1
		}));
		await importRecords(page, [...suspendedFood, ...points], noneAllowed);
		await page.goto('/');

		await expect(page.getByText('Nothing to study')).toBeVisible();
		await expect(moreButtons(page)).toHaveCount(0);
	});

	test.describe('when the grant cannot be saved', () => {
		const failed = 'Not saved, try again: Quota exceeded';

		async function failingButton(page: Page) {
			await importLimits(page, { cards: 0, points: 0 });
			await page.goto('/');
			const more = page.getByRole('button', { name: /^Study more/ });
			await expect(more).toBeVisible();
			await breakStorage(page, 'put');
			return more;
		}

		test('keeps the button, focused, to be pressed again', async ({ page }) => {
			const more = await failingButton(page);

			await more.focus();
			await page.keyboard.press('Enter');

			await expect(page.getByRole('alert')).toHaveText(failed);
			await expect(more).toBeFocused();
			await repairStorage(page);
			await page.keyboard.press('Enter');

			await expect(page.getByRole('link', { name: 'Practise 2 points' })).toBeVisible();
			await expect(page.getByRole('alert')).toHaveCount(0);
		});

		test('gives the button focus again after a slow failure', async ({ page }) => {
			const more = await failingButton(page);
			await holdSettings(page);

			await more.focus();
			await page.keyboard.press('Enter');
			// Only a button that was left disabled long enough to lose focus proves anything.
			await expect(more).toBeDisabled();
			await expect(more).not.toBeFocused();
			await releaseSettings(page);

			await expect(page.getByRole('alert')).toHaveText(failed);
			await expect(more).toBeFocused();
		});

		test('drops the message when a level is pressed', async ({ page }) => {
			const more = await failingButton(page);
			await more.click();
			await expect(page.getByRole('alert')).toHaveText(failed);

			await levelButton(page, 'A1').click();

			await expect(page.getByRole('alert')).toHaveCount(0);
		});
	});
});
