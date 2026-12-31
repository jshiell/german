import { expect, type Locator, type Page } from '@playwright/test';

/** The instant the fake clock starts at, and the `at` of every seeded review. */
export const SEED_TIME = '2026-06-01T12:00:00Z';

const DAY_MS = 24 * 3600 * 1000;

/**
 * Uses up today's allowance by importing an export whose log holds `count` distinct first
 * reviews of keys outside the fixture content, with the clock fixed at `SEED_TIME`. Specs
 * that call this also set `test.use({ timezoneId: 'UTC' })` so the browser's local day is the seeded one.
 */
export async function useUpAllowance(
	page: Page,
	{ kind, count }: { kind: 'card' | 'point'; count: number }
) {
	await page.clock.install({ time: new Date(SEED_TIME) });
	const at = Date.parse(SEED_TIME);
	const reviewLog = Array.from({ length: count }, (_, i) => ({
		key: kind === 'card' ? `card:seed${i}:de-en` : `point:seed${i}`,
		at,
		grade: 'good'
	}));
	const data = {
		schemaVersion: 1,
		exportedAt: SEED_TIME,
		settings: { level: 'A1' },
		records: [],
		reviewLog
	};

	await page.goto('/settings');
	await page.getByLabel('Import progress').setInputFiles({
		name: 'progress.json',
		mimeType: 'application/json',
		buffer: Buffer.from(JSON.stringify(data))
	});
	await expect(page.getByText('Progress imported')).toBeVisible();
}

/** How many reviews are stored. Call it only once the app has opened the progress database. */
export function reviewLogCount(page: Page): Promise<number> {
	return storeCount(page, 'reviewLog');
}

/** How many progress records are stored. Call it as `reviewLogCount` is called. */
export function recordCount(page: Page): Promise<number> {
	return storeCount(page, 'records');
}

function storeCount(page: Page, store: string): Promise<number> {
	return page.evaluate(
		(name) =>
			new Promise<number>((resolve, reject) => {
				const open = indexedDB.open('german-progress');
				open.onerror = () => reject(open.error);
				open.onsuccess = () => {
					const database = open.result;
					const count = database.transaction(name).objectStore(name).count();
					count.onerror = () => reject(count.error);
					count.onsuccess = () => {
						database.close();
						resolve(count.result);
					};
				};
			}),
		store
	);
}

/** The newest stored review. Call it only once the app has opened the progress database. */
export function lastReview(page: Page): Promise<{ key: string; grade: string }> {
	return page.evaluate(
		() =>
			new Promise<{ key: string; grade: string }>((resolve, reject) => {
				const open = indexedDB.open('german-progress');
				open.onerror = () => reject(open.error);
				open.onsuccess = () => {
					const database = open.result;
					const all = database.transaction('reviewLog').objectStore('reviewLog').getAll();
					all.onerror = () => reject(all.error);
					all.onsuccess = () => {
						database.close();
						resolve(all.result.sort((a, b) => a.at - b.at).at(-1));
					};
				};
			})
	);
}

/** Two clicks in one task, so that the second cannot arrive after the first one's save. */
export async function clickTwice(target: Locator) {
	await target.evaluate((element: HTMLElement) => {
		element.click();
		element.click();
	});
}

/**
 * Studies every card of the a2-house deck with the level at A1, then moves the clock on
 * until all four are due again. Installs `page.clock`, so call it before any `goto`.
 */
export async function makeCardsDue(page: Page, { sein = false } = {}) {
	await page.clock.install({ time: new Date(SEED_TIME) });
	await page.goto('/settings');
	await page.getByRole('group', { name: 'Level' }).getByRole('radio', { name: 'A1' }).check();
	await expect(page.getByText('Level saved')).toBeVisible();

	await page.goto('/flashcards/a2-house/study');
	await gradeCards(page, 4);
	await expect(page.getByTestId('reviewed')).toHaveText('4 reviewed');

	if (sein) await practiseSein(page);

	await page.clock.fastForward(60 * DAY_MS);
}

/**
 * Practises both sentences of `e2e-sein` correctly. It falls due again sooner than a card
 * graded Easy.
 */
async function practiseSein(page: Page) {
	await page.goto('/grammar/e2e-sein/practice');
	await page.getByLabel('Answer').fill('bin');
	await page.getByRole('button', { name: 'Check' }).click();
	await page.getByRole('button', { name: 'Next' }).click();
	await page.getByRole('button', { name: 'bist' }).click();
	await page.getByRole('button', { name: 'Next' }).click();
	await expect(page.getByTestId('reviewed')).toHaveText('2 reviewed');
}

/** Reveals and grades Easy the next `count` cards. */
export async function gradeCards(page: Page, count: number) {
	for (let i = 0; i < count; i++) {
		await page.getByRole('button', { name: 'Reveal' }).click();
		await page.getByRole('button', { name: 'Easy' }).click();
	}
}

/** Imports an export with level A1 and these daily limits, from the settings page. */
export async function importLimits(page: Page, limits: { cards: number; points: number }) {
	const data = {
		schemaVersion: 2,
		exportedAt: SEED_TIME,
		settings: { level: 'A1', newPerDay: limits },
		records: [],
		reviewLog: []
	};

	await page.goto('/settings');
	await page.getByLabel('Import progress').setInputFiles({
		name: 'progress.json',
		mimeType: 'application/json',
		buffer: Buffer.from(JSON.stringify(data))
	});
	await expect(page.getByText('Progress imported')).toBeVisible();
}

/**
 * Imports an export whose log holds one Again per entry of `keys`, from the settings page. Installs
 * `page.clock` at `SEED_TIME`, so that the misses are recent, so call it before any `goto`. Specs
 * that call this also set `test.use({ timezoneId: 'UTC' })`.
 */
export async function importMisses(
	page: Page,
	keys: string[],
	{ level = null }: { level?: 'A1' | null } = {}
) {
	await page.clock.install({ time: new Date(SEED_TIME) });
	const at = Date.parse(SEED_TIME);
	await importExport(page, {
		schemaVersion: 2,
		exportedAt: SEED_TIME,
		settings: { level, newPerDay: { cards: 10, points: 5 } },
		records: [],
		reviewLog: keys.map((key) => ({ key, at, grade: 'again' }))
	});
}

/**
 * Makes `Math.random` give `value` and then, draw by draw, `factor` times the one before, from the
 * next `goto` on.
 */
export async function fixRandom(page: Page, value: number, factor = 1) {
	await page.addInitScript(
		([first, step]) => {
			let next = first!;
			Math.random = () => {
				const drawn = next;
				next *= step!;
				return drawn;
			};
		},
		[value, factor]
	);
}

/** Imports an export holding these records and no reviews, from the settings page. */
export async function importRecords(
	page: Page,
	records: object[],
	{
		level = null,
		limits = { cards: 10, points: 5 }
	}: { level?: 'A1' | null; limits?: { cards: number; points: number } } = {}
) {
	await importExport(page, {
		schemaVersion: 3,
		exportedAt: SEED_TIME,
		settings: { level, newPerDay: limits },
		records,
		reviewLog: []
	});
}

/** A reviewed `e2e-brot` card with this interval, next due at `dueAt`. */
export function scheduledBrot(scheduledDays: number, dueAt: string) {
	return {
		key: 'card:e2e-brot:de-en',
		kind: 'card',
		itemId: 'e2e-brot',
		direction: 'de-en',
		suspended: false,
		schedule: {
			cardId: 'e2e',
			stability: 21,
			difficulty: 5,
			state: 2,
			scheduleStatus: 'review',
			dueAt,
			lastReviewAt: SEED_TIME,
			reps: 3,
			lapses: 0,
			scheduledDays,
			learningStep: 0
		},
		updatedAt: 1
	};
}

/** `e2e-sein` reviewed this many times, for `importRecords`. */
export function scheduledSein(reps: number) {
	const { schedule } = scheduledBrot(1, SEED_TIME);
	return {
		key: 'point:e2e-sein',
		kind: 'point',
		itemId: 'e2e-sein',
		suspended: false,
		schedule: { ...schedule, reps },
		updatedAt: 1
	};
}

/** A suspended, never reviewed card, for `importRecords`. */
export function suspendedCard(wordId: string, direction: 'de-en' | 'en-de' | 'forms') {
	return {
		key: `card:${wordId}:${direction}`,
		kind: 'card',
		itemId: wordId,
		direction,
		suspended: true,
		schedule: {},
		updatedAt: 1
	};
}

/** Suspends every `a1-food` card but the last in study order, "to drink". */
export async function suspendAllButOne(page: Page) {
	await importRecords(page, [
		suspendedCard('e2e-brot', 'de-en'),
		suspendedCard('e2e-milch', 'de-en'),
		suspendedCard('e2e-trinken', 'de-en'),
		suspendedCard('e2e-brot', 'en-de'),
		suspendedCard('e2e-milch', 'en-de')
	]);
}

async function importExport(page: Page, data: object) {
	await page.goto('/settings');
	await page.getByLabel('Import progress').setInputFiles({
		name: 'progress.json',
		mimeType: 'application/json',
		buffer: Buffer.from(JSON.stringify(data))
	});
	await expect(page.getByText('Progress imported')).toBeVisible();
}

/** Makes every call of one object store method throw, until `repairStorage`. */
export async function breakStorage(
	page: Page,
	method: 'put' | 'add' | 'delete' | 'getAll' | 'count'
) {
	await page.evaluate((name) => {
		const prototype = IDBObjectStore.prototype as unknown as Record<string, unknown>;
		const original = prototype[name];
		prototype[name] = () => {
			throw new DOMException('Quota exceeded', 'QuotaExceededError');
		};
		Object.assign(window, { repairStorage: () => (prototype[name] = original) });
	}, method);
}

export async function repairStorage(page: Page) {
	await page.evaluate(() => (window as unknown as { repairStorage: () => void }).repairStorage());
}

/** Makes every later read of the settings wait, until `releaseSettings`. */
export async function holdSettings(page: Page) {
	await page.evaluate(
		() =>
			new Promise<void>((held) => {
				const open = indexedDB.open('german-progress');
				open.onsuccess = () => {
					const store = open.result.transaction('settings', 'readwrite').objectStore('settings');
					let released = false;
					Object.assign(window, { releaseSettings: () => (released = true) });
					// A transaction stays open while it has a request outstanding.
					const wait = () => {
						const read = store.count();
						read.onsuccess = () => {
							held();
							if (released) open.result.close();
							else wait();
						};
					};
					wait();
				};
			})
	);
}

export async function releaseSettings(page: Page) {
	await page.evaluate(() =>
		(window as unknown as { releaseSettings: () => void }).releaseSettings()
	);
}

/** Gives the three A1 food cards an Easy grade, which leaves their English to German cards. */
export async function reachEnglishCards(page: Page) {
	await page.goto('/flashcards/a1-food/study');
	await expect(page.getByRole('checkbox', { name: 'Typed' })).toHaveCount(0);
	for (let i = 0; i < 3; i++) {
		await page.getByRole('button', { name: 'Reveal' }).click();
		await page.getByRole('button', { name: 'Easy' }).click();
	}
	await expect(page.getByTestId('front')).toHaveText('bread');
}
