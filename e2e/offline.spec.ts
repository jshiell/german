import { expect, test, type Page } from '@playwright/test';
import { serve } from './serve.ts';

test.use({ serviceWorkers: 'allow' });

/** Waits until the worker has stored the app and controls the page. */
async function takenOver(page: Page) {
	await page.evaluate(async () => {
		await navigator.serviceWorker.ready;
		if (!navigator.serviceWorker.controller)
			await new Promise((resolve) =>
				navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true })
			);
	});
}

test('the app runs with its server gone, and keeps what was studied', async ({ page }) => {
	const server = await serve('build');
	await page.goto(server.url);
	await takenOver(page);
	await server.stop();

	await page.goto(`${server.url}/settings`);
	await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
	await page.goto(`${server.url}/grammar/e2e-haben`);
	await expect(page).toHaveTitle('haben in the present tense – German Review');
	await page.goto(`${server.url}/zz-nope`);
	await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();

	await page.goto(`${server.url}/flashcards/a1-food/study`);
	await page.getByRole('button', { name: 'Reveal' }).click();
	await page.getByRole('button', { name: 'Good' }).click();
	await expect(page.getByRole('button', { name: 'Reveal' })).toBeVisible();

	await page.goto(server.url);
	await page.reload();
	await expect(page.getByText('Streak: 1 day')).toBeVisible();
});
