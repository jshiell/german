<script lang="ts">
	import type { SessionSummary } from '#lib/flashcards/session.ts';

	let { result, emptyText }: { result: SessionSummary; emptyText: string } = $props();
</script>

{#if result.reviewed === 0}
	<p>{emptyText}</p>
{:else}
	<h2>Session complete</h2>
	<p data-testid="reviewed">{result.reviewed} reviewed</p>
	<p data-testid="grade-counts">
		Again {result.counts.again}, Hard {result.counts.hard}, Good {result.counts.good}, Easy {result
			.counts.easy}
	</p>
{/if}
