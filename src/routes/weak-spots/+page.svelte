<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import content from 'virtual:content';
	import { plural } from '#lib/plural.ts';
	import { weakSpots } from '#lib/review/weak-spots.ts';
	import { createStudySession } from '#lib/study/study-session.svelte.ts';

	type WeakSpot = ReturnType<typeof weakSpots>[number];

	const study = createStudySession<WeakSpot>({
		queueFor: ({ records, log, now }) => weakSpots({ content, records, log, now })
	});

	const spots = $derived(study.session?.queue ?? []);
	const words = $derived(spots.filter((spot) => spot.kind === 'card'));
	const points = $derived(spots.filter((spot) => spot.kind === 'point'));

	onMount(() => study.start());
</script>

<svelte:head>
	<title>Weak spots – German Review</title>
</svelte:head>

<p class="actions"><a href={resolve('/')}>Back to home</a></p>

<h1>Weak spots</h1>

{#if study.storeError}
	<p role="alert">Progress storage is unavailable: {study.storeError}</p>
{:else if study.session && spots.length === 0}
	<p class="status">No weak spots</p>
{:else}
	{#if words.length > 0}
		<h2>Words</h2>
		<ul role="list">
			{#each words as { key, card, misses } (key)}
				<li>
					<span lang={card.direction === 'en-de' ? undefined : 'de'}>{card.front}</span>
					→
					<span lang={card.direction === 'de-en' ? undefined : 'de'}>{card.back}</span>, missed {plural(
						misses,
						'time'
					)}
				</li>
			{/each}
		</ul>
	{/if}
	{#if points.length > 0}
		<h2>Grammar points</h2>
		<ul class="tiles" role="list">
			{#each points as { key, point, misses } (key)}
				<li>
					<a href={resolve('/grammar/[point]', { point: point.id })}>
						{point.title}, missed {plural(misses, 'time')}
					</a>
				</li>
			{/each}
		</ul>
	{/if}
{/if}
