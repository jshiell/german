<script lang="ts">
	import { resolve } from '$app/paths';
	import content from 'virtual:content';
	import { pointsForLevel } from '#lib/grammar/points.ts';
	import type { Level } from '#lib/levels.ts';
	import { extraToday } from '#lib/scheduling/allowance.ts';
	import { studyCounts } from '#lib/stats/due.ts';
	import { pointNote } from '#lib/stats/notes.ts';
	import WithProgress, { type Progress } from '#lib/WithProgress.svelte';
	import WithLevel from '#lib/WithLevel.svelte';

	function pointsWaiting(level: Level, { records, log, allowance, limits, now }: Progress) {
		const extra = extraToday(allowance, now);
		return studyCounts({ content, level, records, log, now, limits, extra }).points > 0;
	}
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
			<WithProgress>
				{#snippet children(progress)}
					<p class="actions" class:pending={progress !== null && pointsWaiting(level, progress)}>
						<a href={resolve('/grammar/practice')}>Practise due and new points</a>
					</p>
					<ul class="tiles" role="list">
						{#each points as point (point.id)}
							{@const note = progress && pointNote({ point, ...progress })}
							<li>
								<a href={resolve('/grammar/[point]', { point: point.id })}>
									<span>
										{point.title}
										{#if note}<span class="note">{note}</span>{/if}
									</span>
								</a>
							</li>
						{/each}
					</ul>
				{/snippet}
			</WithProgress>
		{/if}
	{/snippet}
</WithLevel>
