<script lang="ts">
	import { onMount } from 'svelte';
	import { cardsForDeck } from '#lib/flashcards/cards.ts';
	import { buildQueue } from '#lib/flashcards/queue.ts';
	import { currentCard, startSession, type Session } from '#lib/flashcards/session.ts';
	import { getProgressStore } from '#lib/progress/browser.ts';
	import { systemClock } from '#lib/time/clock.ts';

	let { data } = $props();

	let session = $state<Session | null>(null);
	let revealed = $state(false);
	let storeError = $state<string | null>(null);

	const card = $derived(session ? currentCard(session) : undefined);

	onMount(async () => {
		try {
			const store = await getProgressStore();
			const [records, log] = await Promise.all([store.listRecords(), store.listReviewLog()]);
			session = startSession(
				buildQueue({ cards: cardsForDeck(data.deck), records, log, now: systemClock.now() })
			);
		} catch (error) {
			storeError = error instanceof Error ? error.message : String(error);
		}
	});
</script>

<h1>Study {data.deck.topic}</h1>

{#if storeError}
	<p role="alert">Progress storage is unavailable: {storeError}</p>
{:else if card}
	<p data-testid="front">{card.front}</p>
	{#if revealed}
		<p data-testid="back">{card.back}</p>
	{:else}
		<button type="button" onclick={() => (revealed = true)}>Reveal</button>
	{/if}
{/if}
