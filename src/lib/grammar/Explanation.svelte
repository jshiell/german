<script lang="ts">
	import Runs from '#lib/glossary/Runs.svelte';
	import { explanationParagraphs, markedRuns } from '#lib/grammar/explanation.ts';

	let { text }: { text: string } = $props();
</script>

<div class="explanation" data-testid="explanation">
	{#each explanationParagraphs(text) as paragraph, index (index)}
		<p><Runs runs={markedRuns(paragraph)} /></p>
	{/each}
</div>
