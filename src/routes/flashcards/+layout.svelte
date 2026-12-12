<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';

	let { children }: { children: Snippet } = $props();
</script>

<p><a href={resolve('/')}>Back to home</a></p>

{@render children()}
