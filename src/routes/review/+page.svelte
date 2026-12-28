<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import content from 'virtual:content';
	import SessionDone from '#lib/SessionDone.svelte';
	import CardExercise from '#lib/flashcards/CardExercise.svelte';
	import GapExercise from '#lib/grammar/GapExercise.svelte';
	import { storedReps } from '#lib/grammar/points.ts';
	import { setSuspended } from '#lib/flashcards/review.ts';
	import { plural } from '#lib/plural.ts';
	import { buildReviewQueue, type ReviewItem } from '#lib/review/queue.ts';
	import { reviewDueItem } from '#lib/review/review.ts';
	import { currentItem, summary } from '#lib/study/session.ts';
	import { createStudySession } from '#lib/study/study-session.svelte.ts';
	import SaveError from '#lib/study/SaveError.svelte';

	const study = createStudySession<ReviewItem, { dueAt: number; reps: number }>({
		queueFor: ({ records, now }) => buildReviewQueue({ content, records, now }),
		review: reviewDueItem,
		// Only a card has a Suspend button.
		suspend: async ({ store, item, now }) => {
			if (item.kind === 'card')
				await setSuspended({ store, card: item.card, suspended: true, now });
		}
	});
	let typed = $state(false);
	let listen = $state(false);
	// Review counts from the stored records; a save overrides one entry until the next reload.
	let reps = $derived(storedReps(study.records));

	const item = $derived(study.session ? currentItem(study.session) : undefined);
	const itemsLeft = $derived(study.session?.queue.length ?? 0);

	onMount(() => study.start());
</script>

<svelte:head>
	<title>Review – German Review</title>
</svelte:head>

<p class="actions"><a href={resolve('/')}>Back to home</a></p>

<h1>Review</h1>

<SaveError message={study.saveError} />

{#if study.storeError}
	<p role="alert">Progress storage is unavailable: {study.storeError}</p>
{:else if study.session && !item}
	<SessionDone result={summary(study.session)} emptyText="Nothing to review" />
{:else if item}
	<p class="muted" data-testid="progress">{plural(itemsLeft, 'item')} left</p>
	{#if item.kind === 'card'}
		<CardExercise
			card={item.card}
			bind:typed
			bind:listen
			grade={study.grade}
			suspend={study.suspend}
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
{/if}
