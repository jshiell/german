import { expect, test } from '@playwright/test';

// Every key press follows an `await expect(...).toBeFocused()`: saves are async, and a key sent
// before the controls swap lands on the body.

test('a flashcard session can be completed with the keyboard alone', async ({ page }) => {
	await page.goto('/flashcards/a1-food/study');
	const reveal = page.getByRole('button', { name: 'Reveal' });
	const good = page.getByRole('button', { name: 'Good' });

	for (let grades = 0; grades < 12; grades++) {
		await expect(reveal).toBeFocused();
		await page.keyboard.press('Enter');

		await expect(good).toBeFocused();
		await expect(good).toHaveAccessibleDescription(
			(await page.getByTestId('back').textContent()) ?? ''
		);
		await page.keyboard.press('Enter');
	}

	await expect(page.getByTestId('reviewed')).toHaveText('12 reviewed');
});
