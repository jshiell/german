<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { page } from '$app/state';
	import { syncer } from '#lib/sync/browser.ts';
	import '../app.css';

	let { children }: { children: Snippet } = $props();

	// Each does nothing while syncing is off.
	const sync = () => void syncer.now();
	onMount(sync);
</script>

<svelte:window ononline={sync} />
<svelte:document onvisibilitychange={sync} />

<main>
	<!-- Kit reuses a page when only its parameters change, but pages build their state once. -->
	{#key page.url.pathname}
		{@render children()}
	{/key}
</main>
