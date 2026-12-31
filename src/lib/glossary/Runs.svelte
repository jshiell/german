<script lang="ts">
	import type { Run } from '#lib/glossary/runs.ts';

	let { runs }: { runs: Run[] } = $props();
</script>

{#each runs as run, index (index)}{#if run.lang}<span lang={run.lang}>
			{run.text}
		</span>{:else}{run.text}{/if}{/each}
