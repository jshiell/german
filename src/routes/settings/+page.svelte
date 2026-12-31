<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import { LEVELS, type Level } from '#lib/levels.ts';
	import { errorMessage } from '#lib/error-message.ts';
	import { getProgressStore } from '#lib/progress/browser.ts';
	import { parseExport } from '#lib/progress/export.ts';
	import { exportReminderDue } from '#lib/progress/reminder.ts';
	import { CARD_LIMITS, POINT_LIMITS, type Limits } from '#lib/scheduling/limits.ts';
	import { requestPersistence, type PersistenceStatus } from '#lib/progress/persistence.ts';
	import { systemClock } from '#lib/time/clock.ts';
	import { dayKey } from '#lib/time/day.ts';
	import { syncer } from '#lib/sync/browser.ts';
	import { createSavedChoice } from './saved-choice.svelte.ts';
	import Sync from './Sync.svelte';

	const level = createSavedChoice(async (chosen: Level) => {
		const store = await getProgressStore();
		await store.setLevel(chosen);
	});
	const limitChoice = (kind: keyof Limits) =>
		createSavedChoice(async (chosen: number) => {
			const store = await getProgressStore();
			await store.setLimit(kind, chosen);
		});
	const cardLimit = limitChoice('cards');
	const pointLimit = limitChoice('points');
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
			level.load(await store.getLevel());
			const limits = await store.getLimits();
			cardLimit.load(limits.cards);
			pointLimit.load(limits.points);
			await refreshReminder();
		} catch (error) {
			storeError = errorMessage(error);
		}
		persistence = await requestPersistence(navigator.storage);
	});

	// A sync can change the choices while the page is open.
	onMount(() =>
		syncer.onMerged(async () => {
			try {
				const store = await getProgressStore();
				level.replace(await store.getLevel());
				const limits = await store.getLimits();
				cardLimit.replace(limits.cards);
				pointLimit.replace(limits.points);
				await refreshReminder();
			} catch (error) {
				storeError = errorMessage(error);
			}
		})
	);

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
			level.replace(result.data.settings.level);
			cardLimit.replace(result.data.settings.newPerDay.cards);
			pointLimit.replace(result.data.settings.newPerDay.points);
		} catch (error) {
			importError = errorMessage(error);
			return;
		}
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
			link.download = `german-progress-${dayKey(now.getTime())}.json`;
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
</script>

<svelte:head>
	<title>Settings – German Review</title>
</svelte:head>

<p class="actions"><a href={resolve('/')}>Back to home</a></p>

<h1>Settings</h1>

{#if storeError}
	<p role="alert">Progress storage is unavailable: {storeError}</p>
{/if}

<section aria-labelledby="study-heading">
	<h2 id="study-heading">Study</h2>

	<fieldset>
		<legend>Level</legend>
		{#each LEVELS as option (option)}
			<label>
				<input
					type="radio"
					name="level"
					value={option}
					checked={level.value === option}
					onchange={() => level.choose(option)}
				/>
				{option}
			</label>
		{/each}
	</fieldset>

	{#if level.error}
		<p role="alert">Level not saved: {level.error}</p>
	{/if}

	{#if level.saved}
		<p class="status">Level saved</p>
	{/if}

	{#snippet limitGroup(
		legend: string,
		name: string,
		options: readonly number[],
		choice: ReturnType<typeof limitChoice>,
		noun: string
	)}
		<fieldset>
			<legend>{legend}</legend>
			{#each options as option (option)}
				<label>
					<input
						type="radio"
						{name}
						value={option}
						checked={choice.value === option}
						onchange={() => choice.choose(option)}
					/>
					{option}
				</label>
			{/each}
		</fieldset>

		{#if choice.error}
			<p role="alert">{noun} limit not saved: {choice.error}</p>
		{/if}

		{#if choice.saved}
			<p class="status">{noun} limit saved</p>
		{/if}
	{/snippet}

	{@render limitGroup('New cards a day', 'card-limit', CARD_LIMITS, cardLimit, 'Card')}
	{@render limitGroup(
		'New grammar points a day',
		'point-limit',
		POINT_LIMITS,
		pointLimit,
		'Grammar'
	)}
</section>

<section aria-labelledby="backup-heading">
	<h2 id="backup-heading">Backup</h2>

	<button type="button" onclick={exportProgress}>Export progress</button>

	{#if exportError}
		<p role="alert">{exportError}</p>
	{/if}

	<p data-testid="persistence-status">{persistence ? persistenceText[persistence] : ''}</p>

	{#if reminderDue}
		<p data-testid="export-reminder">
			Your progress has not been exported in the last 14 days. Export a backup.
		</p>
	{/if}

	<label>
		Import progress
		<input type="file" accept="application/json,.json" onchange={importProgress} />
	</label>

	{#if syncer.code !== null}
		<p class="status">Syncing is on, so progress from your other devices will be added back.</p>
	{/if}

	{#if importError}
		<p role="alert">
			Import failed: {importError.replace(/\.$/, '')}. Your existing progress is unchanged.
		</p>
	{/if}

	{#if imported}
		<p class="status">Progress imported</p>
	{/if}
</section>

<Sync />
