<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import content from 'virtual:content';
	import SessionDone from '#lib/SessionDone.svelte';
	import CardExercise from '#lib/flashcards/CardExercise.svelte';
	import { plural } from '#lib/plural.ts';
	import { buildReviewQueue, type ReviewItem } from '#lib/review/queue.ts';
	import { reviewDueItem } from '#lib/review/review.ts';
	import { currentItem, summary } from '#lib/study/session.ts';
	import { createStudySession } from '#lib/study/study-session.svelte.ts';

	const study = createStudySession<ReviewItem>({
		queueFor: ({ records, now }) => buildReviewQueue({ content, records, now }),
		review: reviewDueItem
	});
	let typed = $state(false);

	const item = $derived(study.session ? currentItem(study.session) : undefined);
	const itemsLeft = $derived(study.session?.queue.length ?? 0);

	onMount(() => study.start());
</script>

<svelte:head>
	<title>Review – German Review</title>
</svelte:head>

<p class="actions"><a href={resolve('/')}>Back to home</a></p>

<h1>Review</h1>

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
			grade={study.grade}
			suspend={study.suspend}
			advance={study.advance}
		/>
	{/if}
{/if}
