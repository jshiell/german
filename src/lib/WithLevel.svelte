<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import { errorMessage } from '#lib/error-message.ts';
	import type { Level } from '#lib/levels.ts';
	import { getProgressStore } from '#lib/progress/browser.ts';

	/** Shows `children` once a level is stored; `purpose` ends "Choose your level in Settings to …". */
	let { purpose, children }: { purpose: string; children: Snippet<[Level]> } = $props();

	let loaded = $state(false);
	let level = $state<Level | null>(null);
	let storeError = $state<string | null>(null);

	onMount(async () => {
		try {
			level = await (await getProgressStore()).getLevel();
		} catch (error) {
			storeError = errorMessage(error);
		}
		loaded = true;
	});
</script>

{#if storeError}
	<p role="alert">Progress storage is unavailable: {storeError}</p>
{:else if level !== null}
	{@render children(level)}
{:else if loaded}
	<p class="status">
		Choose your level in <a href={resolve('/settings')}>Settings</a> to {purpose}.
	</p>
{/if}
