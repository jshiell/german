<script lang="ts">
	import content from 'virtual:content';
	import GrammarPractice from '#lib/grammar/GrammarPractice.svelte';
	import { pointsForLevel } from '#lib/grammar/points.ts';
	import { buildPointQueue } from '#lib/grammar/queue.ts';
	import { POINTS_STEP } from '#lib/scheduling/allowance.ts';
	import WithLevel from '#lib/WithLevel.svelte';
</script>

<svelte:head>
	<title>Grammar practice – German Review</title>
</svelte:head>

<h1>Grammar practice</h1>

<WithLevel purpose="practise grammar">
	{#snippet children(level)}
		<GrammarPractice
			queueFor={({ records, log, now, extra }) =>
				buildPointQueue({ points: pointsForLevel(content, level), records, log, now, extra })}
			emptyText="Nothing to practise"
			moreStep={POINTS_STEP}
		/>
	{/snippet}
</WithLevel>
