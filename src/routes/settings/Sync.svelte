<script lang="ts">
	import { onMount } from 'svelte';
	import { syncer } from '#lib/sync/browser.ts';
	import { formatCode } from '#lib/sync/code.ts';

	let loaded = $state(false);

	onMount(async () => {
		// Storage that cannot be read is reported by the page.
		await syncer.load().catch(() => {});
		loaded = true;
	});
</script>

<h2>Sync</h2>

{#if loaded}
	{#if syncer.code === null}
		<button type="button" onclick={() => syncer.begin()}>Start syncing</button>
	{:else}
		<p data-testid="sync-code">{formatCode(syncer.code)}</p>
		<p>
			Enter this code in Settings on your other devices. Anyone who has it can read and change your
			progress.
		</p>
		{#if syncer.lastSyncAt !== null}
			<p class="status">Last synced: {new Date(syncer.lastSyncAt).toLocaleString()}</p>
		{/if}
	{/if}

	{#if syncer.error}
		<p role="alert">Not synced: {syncer.error}</p>
	{/if}
{/if}
