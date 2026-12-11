<script lang="ts">
	import { onMount } from 'svelte';
	import { LEVELS, type Level } from '#lib/levels.ts';
	import { getProgressStore } from '#lib/progress/browser.ts';
	import { parseExport } from '#lib/progress/export.ts';
	import { exportReminderDue } from '#lib/progress/reminder.ts';
	import { requestPersistence, type PersistenceStatus } from '#lib/progress/persistence.ts';

	let level = $state<Level | null>(null);
	let levelSaved = $state(false);
	let persistence = $state<PersistenceStatus | null>(null);
	let storeError = $state<string | null>(null);
	let imported = $state(false);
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
			level = await store.getLevel();
			await refreshReminder();
		} catch (error) {
			storeError = error instanceof Error ? error.message : String(error);
		}
		persistence = await requestPersistence(navigator.storage);
	});

	async function chooseLevel(chosen: Level) {
		levelSaved = false;
		const store = await getProgressStore();
		await store.setLevel(chosen);
		level = chosen;
		levelSaved = true;
	}

	async function importProgress(event: Event & { currentTarget: HTMLInputElement }) {
		const file = event.currentTarget.files?.[0];
		if (!file) return;
		const result = parseExport(await file.text());
		if (!result.ok) return;
		const store = await getProgressStore();
		await store.replaceAll(result.data);
		level = result.data.settings.level;
		levelSaved = false;
		imported = true;
		await refreshReminder();
	}

	async function refreshReminder() {
		const store = await getProgressStore();
		const [hasProgress, lastExportAt] = await Promise.all([
			store.hasProgress(),
			store.getLastExportAt()
		]);
		reminderDue = exportReminderDue({ now: Date.now(), lastExportAt, hasProgress });
	}
</script>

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

{#if levelSaved}
	<p>Level saved</p>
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

{#if imported}
	<p>Progress imported</p>
{/if}

<p data-testid="persistence-status">{persistence ? persistenceText[persistence] : ''}</p>
