<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import { LEVELS, type Level } from '#lib/levels.ts';
	import { getProgressStore } from '#lib/progress/browser.ts';
	import { parseExport } from '#lib/progress/export.ts';
	import { exportReminderDue } from '#lib/progress/reminder.ts';
	import { requestPersistence, type PersistenceStatus } from '#lib/progress/persistence.ts';
	import { systemClock } from '#lib/time/clock.ts';

	let level = $state<Level | null>(null);
	let levelSaved = $state(false);
	let levelError = $state<string | null>(null);
	// The level in storage, which the radio returns to when a save fails.
	let savedLevel: Level | null = null;
	let persistence = $state<PersistenceStatus | null>(null);
	let storeError = $state<string | null>(null);
	let exportError = $state<string | null>(null);
	let imported = $state(false);
	let importError = $state<string | null>(null);
	let reminderDue = $state(false);

	const persistenceText: Record<PersistenceStatus, string> = {
		granted: 'Storage is persistent.',
		denied: 'Storage may be cleared by the browser. Export your progress to keep a backup.',
		unsupported:
			'This browser cannot make storage persistent. Export your progress to keep a backup.'
	};

	onMount(async () => {
		try {
			const store = await getProgressStore();
			savedLevel = await store.getLevel();
			level ??= savedLevel;
			await refreshReminder();
		} catch (error) {
			storeError = errorMessage(error);
		}
		persistence = await requestPersistence(navigator.storage);
	});

	async function chooseLevel(chosen: Level) {
		levelSaved = false;
		levelError = null;
		// Set before the first await, so that going back after a failure reaches the radio.
		level = chosen;
		try {
			const store = await getProgressStore();
			await store.setLevel(chosen);
			// Set again: an earlier choice that failed, or the mount, may have moved the radio.
			savedLevel = level = chosen;
			levelError = null;
			levelSaved = true;
		} catch (error) {
			level = savedLevel;
			levelSaved = false;
			levelError = errorMessage(error);
		}
	}

	async function importProgress(event: Event & { currentTarget: HTMLInputElement }) {
		const input = event.currentTarget;
		const file = input.files?.[0];
		if (!file) return;
		// Emptied so that choosing the same file again, say after a failure, is still a change.
		input.value = '';
		imported = false;
		importError = null;
		try {
			const result = parseExport(await file.text());
			if (!result.ok) {
				importError = result.error;
				return;
			}
			const store = await getProgressStore();
			await store.replaceAll(result.data);
			savedLevel = level = result.data.settings.level;
		} catch (error) {
			importError = errorMessage(error);
			return;
		}
		levelSaved = false;
		levelError = null;
		imported = true;
		await refreshReminder();
	}

	async function exportProgress() {
		exportError = null;
		try {
			const store = await getProgressStore();
			const now = new Date(systemClock.now());
			const data = await store.exportData(now.toISOString());
			const url = URL.createObjectURL(
				new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
			);
			const link = document.createElement('a');
			link.href = url;
			link.download = `german-progress-${now.toISOString().slice(0, 10)}.json`;
			link.click();
			setTimeout(() => URL.revokeObjectURL(url), 0);
			try {
				await store.setLastExportAt(now.getTime());
			} catch (error) {
				exportError = `Backup downloaded, but the export date was not saved: ${errorMessage(error)}`;
				return;
			}
			await refreshReminder();
		} catch (error) {
			exportError = `Export failed: ${errorMessage(error)}`;
		}
	}

	async function refreshReminder() {
		try {
			const store = await getProgressStore();
			const [hasProgress, lastExportAt] = await Promise.all([
				store.hasProgress(),
				store.getLastExportAt()
			]);
			reminderDue = exportReminderDue({ now: systemClock.now(), lastExportAt, hasProgress });
			storeError = null;
		} catch (error) {
			storeError = errorMessage(error);
		}
	}

	function errorMessage(error: unknown) {
		return error instanceof Error ? error.message : String(error);
	}
</script>

<svelte:head>
	<title>Settings – German Review</title>
</svelte:head>

<p class="actions"><a href={resolve('/')}>Back to home</a></p>

<h1>Settings</h1>

{#if storeError}
	<p role="alert">Progress storage is unavailable: {storeError}</p>
{/if}

<fieldset>
	<legend>Level</legend>
	{#each LEVELS as option (option)}
		<label>
			<input
				type="radio"
				name="level"
				value={option}
				checked={level === option}
				onchange={() => chooseLevel(option)}
			/>
			{option}
		</label>
	{/each}
</fieldset>

{#if levelError}
	<p role="alert">Level not saved: {levelError}</p>
{/if}

{#if levelSaved}
	<p class="status">Level saved</p>
{/if}

<button type="button" onclick={exportProgress}>Export progress</button>

{#if exportError}
	<p role="alert">{exportError}</p>
{/if}

<label>
	Import progress
	<input type="file" accept="application/json,.json" onchange={importProgress} />
</label>

{#if reminderDue}
	<p data-testid="export-reminder">
		Your progress has not been exported in the last 14 days. Export a backup.
	</p>
{/if}

{#if importError}
	<p role="alert">Import failed: {importError}. Your existing progress is unchanged.</p>
{/if}

{#if imported}
	<p class="status">Progress imported</p>
{/if}

<p data-testid="persistence-status">{persistence ? persistenceText[persistence] : ''}</p>
