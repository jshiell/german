import { expect, type Locator, type Page } from '@playwright/test';

/** The instant the fake clock starts at, and the `at` of every seeded review. */
export const SEED_TIME = '2026-06-01T12:00:00Z';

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
	return page.evaluate(
		() =>
			new Promise<number>((resolve, reject) => {
				const open = indexedDB.open('german-progress');
				open.onerror = () => reject(open.error);
				open.onsuccess = () => {
					const database = open.result;
					const count = database.transaction('reviewLog').objectStore('reviewLog').count();
					count.onerror = () => reject(count.error);
					count.onsuccess = () => {
						database.close();
						resolve(count.result);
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
