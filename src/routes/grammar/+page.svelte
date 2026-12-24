<script lang="ts">
	import { resolve } from '$app/paths';
	import content from 'virtual:content';
	import { pointsForLevel } from '#lib/grammar/points.ts';
	import WithLevel from '#lib/WithLevel.svelte';
</script>

<svelte:head>
	<title>Grammar – German Review</title>
</svelte:head>

<h1>Grammar</h1>

<WithLevel purpose="see grammar points">
	{#snippet children(level)}
		{@const points = pointsForLevel(content, level)}
		<h2>Level {level}</h2>
		{#if points.length === 0}
			<p class="status">No grammar points at this level yet.</p>
		{:else}
			<p class="actions"><a href={resolve('/grammar/practice')}>Practise due</a></p>
			<ul class="tiles" role="list">
				{#each points as point (point.id)}
					<li>
						<a href={resolve('/grammar/[point]', { point: point.id })}>{point.title}</a>
					</li>
				{/each}
			</ul>
		{/if}
	{/snippet}
</WithLevel>
