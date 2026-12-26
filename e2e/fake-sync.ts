import type { Page } from '@playwright/test';

/**
 * Answers `/sync` as a service with nothing stored, so that syncing can be turned on without a
 * server of its own. `sync.spec.ts` runs the real one.
 */
export async function fakeSyncService(page: Page) {
	await page.route(/\/sync$/, (route) =>
		route.fulfill({
			status: route.request().method() === 'GET' ? 404 : 204,
			headers: { 'Sync-Service': '1' }
		})
	);
}
