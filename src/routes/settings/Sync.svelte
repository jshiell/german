<script lang="ts">
	import { onMount } from 'svelte';
	import { errorMessage } from '#lib/error-message.ts';
	import { syncer } from '#lib/sync/browser.ts';
	import { formatCode } from '#lib/sync/code.ts';
	import { dayTimeLabel } from '#lib/time/day.ts';

	let loaded = $state(false);
	let typed = $state('');
	let stopError = $state<string | null>(null);

	async function join(event: SubmitEvent) {
		event.preventDefault();
		await syncer.join(typed);
		if (syncer.error === null) typed = '';
	}

	async function stop() {
		stopError = null;
		try {
			await syncer.stop();
		} catch (error) {
			stopError = errorMessage(error);
		}
	}

	onMount(async () => {
		try {
			await syncer.load();
			loaded = true;
		} catch {
			// The page reports storage that cannot be read, and then there is nothing to offer here.
		}
	});
</script>

<section aria-labelledby="sync-heading">
	<h2 id="sync-heading">Sync</h2>

	{#if loaded}
		{#if syncer.code === null}
			<p id="sync-note" class="muted">
				Start syncing copies your progress to this site’s server and shows a code. Enter it on your
				other devices to share your progress, level and daily limits. Anyone who has the code can
				read and change them, and the server’s copy is not a backup.
			</p>
			<button type="button" aria-describedby="sync-note" onclick={() => syncer.begin()}>
				Start syncing
			</button>
			<form onsubmit={join}>
				<label>
					Sync code from another device
					<input
						bind:value={typed}
						autocomplete="off"
						autocapitalize="characters"
						spellcheck="false"
					/>
				</label>
				<button type="submit" class="secondary">Join</button>
			</form>
		{:else}
			<p data-testid="sync-code">{formatCode(syncer.code)}</p>
			<p>
				Enter this code in Settings on your other devices. Anyone who has it can read and change
				your progress.
			</p>
			{#if syncer.lastSyncAt !== null}
				<p class="status">Last synced: {dayTimeLabel(syncer.lastSyncAt)}</p>
			{/if}
			<button type="button" onclick={() => syncer.now()}>Sync now</button>
			<button type="button" class="secondary" onclick={stop}>Stop syncing</button>
		{/if}

		{#if syncer.error}
			<p role="alert">Not synced: {syncer.error}</p>
		{/if}
		{#if stopError}
			<p role="alert">Syncing not stopped: {stopError}</p>
		{/if}
	{/if}
</section>
