<script lang="ts">
	import { onMount } from 'svelte';
	import { cardsForDeck } from '#lib/flashcards/cards.ts';
	import { buildQueue } from '#lib/flashcards/queue.ts';
	import { reviewCard } from '#lib/flashcards/review.ts';
	import {
		answer,
		currentCard,
		startSession,
		summary,
		type Session
	} from '#lib/flashcards/session.ts';
	import { getProgressStore } from '#lib/progress/browser.ts';
	import type { ProgressStore } from '#lib/progress/store.ts';
	import { createScheduler, type GradeName, type Scheduler } from '#lib/scheduling/scheduler.ts';
	import { systemClock } from '#lib/time/clock.ts';

	let { data } = $props();

	let session = $state<Session | null>(null);
	let revealed = $state(false);
	let storeError = $state<string | null>(null);
	let store: ProgressStore | undefined;
	let scheduler: Scheduler | undefined;

	const card = $derived(session ? currentCard(session) : undefined);

	onMount(async () => {
		try {
			store = await getProgressStore();
			scheduler = await createScheduler();
			const [records, log] = await Promise.all([store.listRecords(), store.listReviewLog()]);
			session = startSession(
				buildQueue({ cards: cardsForDeck(data.deck), records, log, now: systemClock.now() })
			);
		} catch (error) {
			storeError = error instanceof Error ? error.message : String(error);
		}
	});

	const GRADES: { grade: GradeName; label: string }[] = [
		{ grade: 'again', label: 'Again' },
		{ grade: 'hard', label: 'Hard' },
		{ grade: 'good', label: 'Good' },
		{ grade: 'easy', label: 'Easy' }
	];

	async function grade(chosen: GradeName) {
		if (!session || !card || !store || !scheduler) return;
		const now = systemClock.now();
		try {
			const { dueAt } = await reviewCard({ scheduler, store, card, grade: chosen, now });
			session = answer(session, chosen, dueAt, now);
			revealed = false;
		} catch (error) {
			storeError = error instanceof Error ? error.message : String(error);
		}
	}
</script>

<h1>Study {data.deck.topic}</h1>

{#if storeError}
	<p role="alert">Progress storage is unavailable: {storeError}</p>
{:else if session && !card}
	{@const result = summary(session)}
	{#if result.reviewed === 0}
		<p>Nothing to study</p>
	{:else}
		<h2>Session complete</h2>
		<p data-testid="reviewed">{result.reviewed} reviewed</p>
	{/if}
{:else if card}
	<p data-testid="front">{card.front}</p>
	{#if revealed}
		<p data-testid="back">{card.back}</p>
		<div role="group" aria-label="Grade">
			{#each GRADES as { grade: name, label } (name)}
				<button type="button" onclick={() => grade(name)}>{label}</button>
			{/each}
		</div>
	{:else}
		<button type="button" onclick={() => (revealed = true)}>Reveal</button>
	{/if}
{/if}
