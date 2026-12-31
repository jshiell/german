<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import content from 'virtual:content';
	import SessionDone from '#lib/SessionDone.svelte';
	import CardExercise from '#lib/flashcards/CardExercise.svelte';
	import GapExercise from '#lib/grammar/GapExercise.svelte';
	import { storedReps } from '#lib/grammar/points.ts';
	import { plural } from '#lib/plural.ts';
	import {
		MIN_MISSES,
		practiceOrder,
		practiceReps,
		practiceReview,
		weakSpots,
		WINDOW_DAYS
	} from '#lib/review/weak-spots.ts';
	import { currentItem, summary } from '#lib/study/session.ts';
	import { createStudySession } from '#lib/study/study-session.svelte.ts';

	type WeakSpot = ReturnType<typeof weakSpots>[number];

	const study = createStudySession<WeakSpot, { dueAt: number; reps: number }>({
		queueFor: ({ records, log, now }) => {
			spots = weakSpots({ content, records, log, now });
			const keys = spots.map(({ key }) => key);
			reps = practiceReps(storedReps(records), keys, Math.random);
			return practiceOrder(spots, Math.random);
		},
		review: async ({ item, grade, now }) =>
			practiceReview({ grade, now, reps: reps[item.key] ?? 0 })
	});
	let practising = $state(false);
	let typed = $state(false);
	let listen = $state(false);
	// The count each point's sentence comes from: drawn on load, and moved on by each practised one.
	let reps: Record<string, number> = $state({});

	// The list keeps this order, most misses first; practice takes its own.
	let spots: WeakSpot[] = $state.raw([]);
	const words = $derived(spots.filter((spot) => spot.kind === 'card'));
	const points = $derived(spots.filter((spot) => spot.kind === 'point'));
	const item = $derived(study.session ? currentItem(study.session) : undefined);

	/** A row says how often only above the least that lists it, which the page says once. */
	const missedText = (misses: number) =>
		misses > MIN_MISSES ? `, missed ${plural(misses, 'time')}` : '';

	onMount(() => study.start());
</script>

<svelte:head>
	<title>Weak spots – German Review</title>
</svelte:head>

<p class="actions"><a href={resolve('/')}>Back to home</a></p>

<h1>Weak spots</h1>

{#if study.storeError}
	<p role="alert">Progress storage is unavailable: {study.storeError}</p>
{:else if practising && item}
	{#if item.kind === 'card'}
		<CardExercise
			card={item.card}
			bind:typed
			bind:listen
			grade={study.grade}
			advance={study.advance}
		/>
	{:else}
		<GapExercise
			entry={item}
			reps={reps[item.key] ?? 0}
			grade={study.grade}
			onreps={(key, count) => (reps = { ...reps, [key]: count })}
			advance={study.advance}
		/>
	{/if}
{:else if practising && study.session}
	<SessionDone result={summary(study.session)} emptyText="No weak spots" />
{:else if study.session && spots.length === 0}
	<p class="status">No weak spots</p>
{:else if study.session}
	<button type="button" onclick={() => (practising = true)}>Practise these</button>
	<p class="muted">
		Missed {MIN_MISSES} or more times in the last {WINDOW_DAYS} days, most missed first.
	</p>
	{#if words.length > 0}
		<h2>Words</h2>
		<ul class="tiles" role="list">
			{#each words as { key, card, misses } (key)}
				<li>
					<a href={resolve(`/search?q=${encodeURIComponent(card.word.lemma)}`)}>
						<span>
							<span lang={card.direction === 'en-de' ? undefined : 'de'}>{card.front}</span>
							→
							<span lang={card.direction === 'de-en' ? undefined : 'de'}>
								{card.back}
							</span>{missedText(misses)}
						</span>
					</a>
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
						{point.title}{missedText(misses)}
					</a>
				</li>
			{/each}
		</ul>
	{/if}
{/if}
