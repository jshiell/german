<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import content from 'virtual:content';
	import SessionDone from '#lib/SessionDone.svelte';
	import { buildReviewQueue, type ReviewItem } from '#lib/review/queue.ts';
	import { currentItem, summary } from '#lib/study/session.ts';
	import { createStudySession } from '#lib/study/study-session.svelte.ts';

	const study = createStudySession<ReviewItem>({
		queueFor: ({ records, now }) => buildReviewQueue({ content, records, now })
	});

	const item = $derived(study.session ? currentItem(study.session) : undefined);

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
{/if}
