import { expect, test } from '@playwright/test';
import { pages } from './pages.ts';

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
