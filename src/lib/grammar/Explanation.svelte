<script lang="ts">
	import { explanationParagraphs } from '#lib/grammar/explanation.ts';

	let { text }: { text: string } = $props();
</script>

<div class="explanation" data-testid="explanation">
	{#each explanationParagraphs(text) as paragraph, index (index)}
		<p>{paragraph}</p>
	{/each}
</div>
