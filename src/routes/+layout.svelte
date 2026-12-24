<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import '../app.css';

	let { children }: { children: Snippet } = $props();
</script>

<main>
	<!-- Kit reuses a page when only its parameters change, but pages build their state once. -->
	{#key page.url.pathname}
		{@render children()}
	{/key}
</main>
