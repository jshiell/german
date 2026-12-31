import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { breakStorage, repairStorage } from './seed.ts';

test('the settings page links back to the home page', async ({ page }) => {
	await page.goto('/settings');
	const home = page.getByRole('link', { name: 'Back to home' });
	await expect(home).toHaveCount(1);

	await home.click();

	await expect(page).toHaveURL('/');
	await expect(page.getByTestId('dashboard')).toBeVisible();
});

test('groups the settings under the headings Study, Backup and Sync', async ({ page }) => {
	await page.goto('/settings');
	const region = (name: string) => page.getByRole('region', { name, exact: true });

	await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Study', 'Backup', 'Sync']);
	for (const name of ['Level', 'New cards a day', 'New grammar points a day']) {
		await expect(region('Study').getByRole('group', { name })).toBeVisible();
	}
	await expect(region('Backup').getByRole('button', { name: 'Export progress' })).toBeVisible();
	await expect(region('Backup').getByLabel('Import progress')).toBeVisible();
	await expect(region('Sync').getByRole('button', { name: 'Start syncing' })).toBeVisible();
});

test('choosing a level saves it and keeps it after a reload', async ({ page }) => {
	await page.goto('/settings');
	const group = page.getByRole('group', { name: 'Level' });

	await group.getByRole('radio', { name: 'B1' }).check();

	await expect(page.getByText('Level saved')).toBeVisible();
	await page.reload();
	await expect(group.getByRole('radio', { name: 'B1' })).toBeChecked();
	await expect(page.getByTestId('persistence-status')).not.toBeEmpty();
});

const validExport = {
	schemaVersion: 1,
	exportedAt: '2026-01-01T00:00:00.000Z',
	settings: { level: 'A2' },
	records: [
		{
			key: 'card:essen:de-en',
			kind: 'card',
			itemId: 'essen',
			direction: 'de-en',
			suspended: false,
			schedule: { due: '2026-01-02T00:00:00.000Z' },
			updatedAt: 1000
		}
	],
	reviewLog: [{ key: 'card:essen:de-en', at: 5000, grade: 'good' }]
};

function exportFile(data: unknown) {
	return {
		name: 'progress.json',
		mimeType: 'application/json',
		buffer: Buffer.from(JSON.stringify(data))
	};
}

test('shows no export reminder before there is any progress', async ({ page }) => {
	await page.goto('/settings');

	await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
	await expect(page.getByTestId('export-reminder')).toHaveCount(0);
});

test('reminds the user to export once progress exists and was never exported', async ({ page }) => {
	await page.goto('/settings');

	await page.getByLabel('Import progress').setInputFiles(exportFile(validExport));

	await expect(page.getByTestId('export-reminder')).toBeVisible();
});

test('shows the storage status and the reminder right after the Export button', async ({
	page
}) => {
	await page.goto('/settings');
	await page.getByLabel('Import progress').setInputFiles(exportFile(validExport));

	await expect(
		page
			.getByRole('region', { name: 'Backup' })
			.locator(
				'button + [data-testid="persistence-status"] + [data-testid="export-reminder"] + label'
			)
	).toHaveCount(1);
});

function limitRadio(page: Page, legend: string, value: string) {
	return page.getByRole('group', { name: legend }).getByRole('radio', { name: value, exact: true });
}

test('exporting downloads the progress and clears the reminder', async ({ page }) => {
	await page.goto('/settings');
	await page.getByLabel('Import progress').setInputFiles(exportFile(validExport));
	await expect(page.getByTestId('export-reminder')).toBeVisible();

	await limitRadio(page, 'New cards a day', '20').check();
	await expect(page.getByText('Card limit saved')).toBeVisible();
	await limitRadio(page, 'New grammar points a day', '3').check();
	await expect(page.getByText('Grammar limit saved')).toBeVisible();

	const downloadPromise = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Export progress' }).click();
	const download = await downloadPromise;

	const text = await readFile((await download.path()) as string, 'utf8');
	const exported = JSON.parse(text);
	expect(exported.schemaVersion).toBe(3);
	expect(exported.settings.level).toBe('A2');
	expect(exported.settings.newPerDay).toEqual({ cards: 20, points: 3 });
	expect(exported.records.map((r: { key: string }) => r.key)).toEqual(['card:essen:de-en']);
	await expect(page.getByTestId('export-reminder')).toHaveCount(0);
});

test.describe('east of UTC', () => {
	test.use({ timezoneId: 'Pacific/Auckland' });

	test('the backup is named with the local date', async ({ page }) => {
		// 01:00 on 10 June in Auckland.
		await page.clock.install({ time: new Date('2026-06-09T13:00:00Z') });
		await page.goto('/settings');
		await expect(page.getByTestId('persistence-status')).not.toBeEmpty();

		const downloadPromise = page.waitForEvent('download');
		await page.getByRole('button', { name: 'Export progress' }).click();

		expect((await downloadPromise).suggestedFilename()).toBe('german-progress-2026-06-10.json');
	});
});

test('the export reminder returns once the last export is more than 14 days old', async ({
	page
}) => {
	const fifteenDays = 15 * 24 * 60 * 60 * 1000;
	await page.clock.install({ time: new Date('2026-06-01T10:00:00Z') });
	await page.goto('/settings');
	await page.getByLabel('Import progress').setInputFiles(exportFile(validExport));
	await expect(page.getByTestId('export-reminder')).toBeVisible();

	const downloadPromise = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Export progress' }).click();
	await downloadPromise;
	await expect(page.getByTestId('export-reminder')).toHaveCount(0);

	await page.clock.fastForward(fifteenDays);
	await page.reload();

	await expect(page.getByTestId('export-reminder')).toBeVisible();
});

test.describe('importing a bad file', () => {
	const badFiles = [
		['an unknown key', exportFile({ ...validExport, extra: true })],
		[
			'text that is not JSON',
			{ name: 'notes.json', mimeType: 'application/json', buffer: Buffer.from('nope') }
		]
	] as const;

	for (const [label, file] of badFiles) {
		test(`shows an error and keeps the existing data for ${label}`, async ({ page }) => {
			await page.goto('/settings');
			await page.getByLabel('Import progress').setInputFiles(exportFile(validExport));
			await expect(page.getByText('Progress imported')).toBeVisible();

			await page.getByLabel('Import progress').setInputFiles(file);

			await expect(page.getByRole('alert')).toContainText('Import failed');
			await expect(page.getByText('Progress imported')).toHaveCount(0);
			await page.reload();
			await expect(
				page.getByRole('group', { name: 'Level' }).getByRole('radio', { name: 'A2' })
			).toBeChecked();
		});
	}
});

test('importing a valid export confirms it and selects the imported level', async ({ page }) => {
	await page.goto('/settings');

	await page.getByLabel('Import progress').setInputFiles(exportFile(validExport));

	await expect(page.getByText('Progress imported')).toBeVisible();
	await expect(
		page.getByRole('group', { name: 'Level' }).getByRole('radio', { name: 'A2' })
	).toBeChecked();
});

function levelRadio(page: Page, level: string) {
	return page.getByRole('group', { name: 'Level' }).getByRole('radio', { name: level });
}

test('a failed level save is shown and the saved level stays selected', async ({ page }) => {
	await page.goto('/settings');
	await levelRadio(page, 'A2').check();
	await expect(page.getByText('Level saved')).toBeVisible();
	await page.reload();
	await expect(page.getByTestId('persistence-status')).not.toBeEmpty();
	await breakStorage(page, 'put');

	await levelRadio(page, 'B1').click();

	await expect(page.getByRole('alert')).toHaveText('Level not saved: Quota exceeded');
	await expect(levelRadio(page, 'A2')).toBeChecked();
	await expect(page.getByText('Level saved')).toHaveCount(0);

	await repairStorage(page);
	await levelRadio(page, 'B1').click();

	await expect(page.getByText('Level saved')).toBeVisible();
	await expect(page.getByRole('alert')).toHaveCount(0);
});

/** Clicks two level radios in one task, so that the second lands before the first is saved. */
async function clickLevels(page: Page, first: string, second: string) {
	await page.evaluate(
		(levels) => {
			for (const level of levels) {
				document.querySelector<HTMLInputElement>(`input[name="level"][value="${level}"]`)?.click();
			}
		},
		[first, second]
	);
}

test('two failed level saves go back to the saved level', async ({ page }) => {
	await page.goto('/settings');
	await levelRadio(page, 'A2').check();
	await expect(page.getByText('Level saved')).toBeVisible();
	await expect(page.getByTestId('persistence-status')).not.toBeEmpty();
	await breakStorage(page, 'put');

	await clickLevels(page, 'A1', 'B1');

	await expect(page.getByRole('alert')).toContainText('Level not saved');
	await expect(levelRadio(page, 'A2')).toBeChecked();
});

test('a failed first level save leaves no level selected', async ({ page }) => {
	await page.goto('/settings');
	await expect(page.getByTestId('persistence-status')).not.toBeEmpty();
	await breakStorage(page, 'put');

	await levelRadio(page, 'A1').click();

	await expect(page.getByRole('alert')).toContainText('Level not saved');
	await expect(page.getByRole('group', { name: 'Level' }).locator('input:checked')).toHaveCount(0);
});

test('a level save that succeeds after a failed one wins', async ({ page }) => {
	await page.goto('/settings');
	await levelRadio(page, 'A2').check();
	await expect(page.getByText('Level saved')).toBeVisible();
	await page.evaluate(() => {
		const put = IDBObjectStore.prototype.put;
		IDBObjectStore.prototype.put = function (...args) {
			if (args[0] === 'A1') throw new DOMException('Quota exceeded', 'QuotaExceededError');
			return put.apply(this, args);
		};
	});

	await clickLevels(page, 'A1', 'B1');

	await expect(page.getByText('Level saved')).toBeVisible();
	await expect(page.getByRole('alert')).toHaveCount(0);
	await expect(levelRadio(page, 'B1')).toBeChecked();
});

test('a level save that fails after a successful one wins', async ({ page }) => {
	await page.goto('/settings');
	await expect(page.getByTestId('persistence-status')).not.toBeEmpty();
	await page.evaluate(() => {
		const put = IDBObjectStore.prototype.put;
		IDBObjectStore.prototype.put = function (...args) {
			const request = put.apply(this, args);
			// Aborting once this write's request succeeds fails it after the one started before it.
			if (args[0] === 'B1') {
				request.addEventListener('success', () => request.transaction?.abort());
			}
			return request;
		};
	});

	await clickLevels(page, 'A1', 'B1');

	await expect(page.getByRole('alert')).toContainText('Level not saved');
	await expect(page.getByText('Level saved')).toHaveCount(0);
	await expect(levelRadio(page, 'A1')).toBeChecked();
});

test('a failed export is shown and nothing is downloaded', async ({ page }) => {
	await page.goto('/settings');
	await page.getByLabel('Import progress').setInputFiles(exportFile(validExport));
	await expect(page.getByTestId('export-reminder')).toBeVisible();
	await expect(page.getByTestId('persistence-status')).not.toBeEmpty();
	await breakStorage(page, 'getAll');
	let downloads = 0;
	page.on('download', () => downloads++);

	await page.getByRole('button', { name: 'Export progress' }).click();

	await expect(page.getByRole('alert')).toHaveText('Export failed: Quota exceeded');
	expect(downloads).toBe(0);
	await expect(page.getByTestId('export-reminder')).toBeVisible();

	await repairStorage(page);
	const download = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Export progress' }).click();
	await download;

	await expect(page.getByRole('alert')).toHaveCount(0);
});

test('a backup that downloads but is not recorded says so', async ({ page }) => {
	await page.goto('/settings');
	await page.getByLabel('Import progress').setInputFiles(exportFile(validExport));
	await expect(page.getByTestId('export-reminder')).toBeVisible();
	await expect(page.getByTestId('persistence-status')).not.toBeEmpty();
	await breakStorage(page, 'put');

	const download = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Export progress' }).click();
	await download;

	await expect(page.getByRole('alert')).toHaveText(
		'Backup downloaded, but the export date was not saved: Quota exceeded'
	);
	await expect(page.getByTestId('export-reminder')).toBeVisible();
});

test('a failed import write is shown and keeps the existing data', async ({ page }) => {
	await page.goto('/settings');
	await page.getByLabel('Import progress').setInputFiles(exportFile(validExport));
	await expect(page.getByText('Progress imported')).toBeVisible();
	await expect(page.getByTestId('persistence-status')).not.toBeEmpty();
	await breakStorage(page, 'put');

	await page
		.getByLabel('Import progress')
		.setInputFiles(exportFile({ ...validExport, settings: { level: 'B1' } }));

	await expect(page.getByRole('alert')).toHaveText(
		'Import failed: Quota exceeded. Your existing progress is unchanged.'
	);
	await expect(page.getByText('Progress imported')).toHaveCount(0);
	await page.reload();
	await expect(levelRadio(page, 'A2')).toBeChecked();
});

test('an import clears an earlier level error', async ({ page }) => {
	await page.goto('/settings');
	await expect(page.getByTestId('persistence-status')).not.toBeEmpty();
	await breakStorage(page, 'put');
	await levelRadio(page, 'B1').click();
	await expect(page.getByRole('alert')).toContainText('Level not saved');
	await repairStorage(page);

	await page.getByLabel('Import progress').setInputFiles(exportFile(validExport));

	await expect(page.getByText('Progress imported')).toBeVisible();
	await expect(page.getByRole('alert')).toHaveCount(0);
});

test('a file that failed to import can be chosen again', async ({ page }) => {
	await page.goto('/settings');
	const input = page.getByLabel('Import progress');

	await input.setInputFiles({
		name: 'notes.json',
		mimeType: 'application/json',
		buffer: Buffer.from('nope')
	});

	await expect(page.getByRole('alert')).toContainText('Import failed');
	await expect(input).toHaveValue('');
});

test('a file that is not JSON is reported with one full stop', async ({ page }) => {
	await page.goto('/settings');

	await page.getByLabel('Import progress').setInputFiles({
		name: 'notes.json',
		mimeType: 'application/json',
		buffer: Buffer.from('nope')
	});

	await expect(page.getByRole('alert')).toHaveText(
		'Import failed: The file is not valid JSON. Your existing progress is unchanged.'
	);
});

test('a reminder that cannot be read does not fail the import', async ({ page }) => {
	await page.goto('/settings');
	await expect(page.getByTestId('persistence-status')).not.toBeEmpty();
	await breakStorage(page, 'count');

	await page.getByLabel('Import progress').setInputFiles(exportFile(validExport));

	await expect(page.getByText('Progress imported')).toBeVisible();
	await expect(page.getByRole('alert')).toHaveText(
		'Progress storage is unavailable: Quota exceeded'
	);

	await repairStorage(page);
	const download = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Export progress' }).click();
	await download;

	await expect(page.getByRole('alert')).toHaveCount(0);
});

test('a reminder that cannot be read does not fail the export', async ({ page }) => {
	await page.goto('/settings');
	await page.getByLabel('Import progress').setInputFiles(exportFile(validExport));
	await expect(page.getByTestId('export-reminder')).toBeVisible();
	await expect(page.getByTestId('persistence-status')).not.toBeEmpty();
	await breakStorage(page, 'count');

	const download = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Export progress' }).click();
	await download;

	await expect(page.getByRole('alert')).toHaveText(
		'Progress storage is unavailable: Quota exceeded'
	);
});

const limitGroups = [
	{ legend: 'New cards a day', name: 'Card', initial: '10', chosen: '20' },
	{ legend: 'New grammar points a day', name: 'Grammar', initial: '5', chosen: '10' }
];

for (const { legend, name, initial, chosen } of limitGroups) {
	test(`a chosen limit of ${legend.toLowerCase()} is kept after a reload`, async ({ page }) => {
		await page.goto('/settings');
		await expect(limitRadio(page, legend, initial)).toBeChecked();

		await limitRadio(page, legend, chosen).check();

		await expect(page.getByText(`${name} limit saved`)).toBeVisible();
		await page.reload();
		await expect(limitRadio(page, legend, chosen)).toBeChecked();
	});

	test(`a failed save of ${legend.toLowerCase()} is shown and keeps the stored one`, async ({
		page
	}) => {
		await page.goto('/settings');
		await expect(limitRadio(page, legend, initial)).toBeChecked();
		await expect(page.getByTestId('persistence-status')).not.toBeEmpty();
		await breakStorage(page, 'put');

		await limitRadio(page, legend, chosen).click();

		await expect(page.getByRole('alert')).toHaveText(`${name} limit not saved: Quota exceeded`);
		await expect(limitRadio(page, legend, initial)).toBeChecked();
		await expect(page.getByText(`${name} limit saved`)).toHaveCount(0);
	});
}

for (const { version, settings, cards, points } of [
	{
		version: 3,
		settings: { level: 'A2', newPerDay: { cards: 20, points: 3 } },
		cards: 20,
		points: 3
	},
	{
		version: 2,
		settings: { level: 'A2', newPerDay: { cards: 5, points: 3 } },
		cards: 5,
		points: 3
	},
	{ version: 1, settings: { level: 'A2' }, cards: 10, points: 5 }
]) {
	test(`importing a version ${version} backup moves the limit radios`, async ({ page }) => {
		await page.goto('/settings');
		await limitRadio(page, 'New cards a day', '20').check();
		await expect(page.getByText('Card limit saved')).toBeVisible();
		await limitRadio(page, 'New grammar points a day', '10').check();
		await expect(page.getByText('Grammar limit saved')).toBeVisible();

		await page
			.getByLabel('Import progress')
			.setInputFiles(exportFile({ ...validExport, schemaVersion: version, settings }));

		await expect(page.getByText('Progress imported')).toBeVisible();
		await expect(limitRadio(page, 'New cards a day', String(cards))).toBeChecked();
		await expect(limitRadio(page, 'New grammar points a day', String(points))).toBeChecked();
		await expect(page.getByText(/limit saved/)).toHaveCount(0);
	});
}

test('an import clears an earlier limit error', async ({ page }) => {
	await page.goto('/settings');
	await expect(limitRadio(page, 'New cards a day', '10')).toBeChecked();
	await expect(page.getByTestId('persistence-status')).not.toBeEmpty();
	await breakStorage(page, 'put');
	await limitRadio(page, 'New cards a day', '20').click();
	await expect(page.getByRole('alert')).toContainText('Card limit not saved');
	await repairStorage(page);

	await page.getByLabel('Import progress').setInputFiles(exportFile(validExport));

	await expect(page.getByText('Progress imported')).toBeVisible();
	await expect(page.getByRole('alert')).toHaveCount(0);
});
