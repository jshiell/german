<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { cardsForDeck, type FlashCard } from '#lib/flashcards/cards.ts';
	import { deckSlug } from '#lib/flashcards/decks.ts';
	import { listSuspended, setSuspended } from '#lib/flashcards/review.ts';
	import { errorMessage } from '#lib/error-message.ts';
	import { getProgressStore } from '#lib/progress/browser.ts';
	import type { ProgressStore } from '#lib/progress/store.ts';
	import { systemClock } from '#lib/time/clock.ts';

	let { data } = $props();
	const slug = $derived(deckSlug(data.deck));

	let store: ProgressStore | undefined;
	let suspended = $state<FlashCard[]>([]);
	let storeError = $state<string | null>(null);

	async function refresh() {
		if (!store) return;
		suspended = listSuspended(await store.listRecords(), cardsForDeck(data.deck));
	}

	onMount(async () => {
		try {
			store = await getProgressStore();
			await refresh();
		} catch (error) {
			storeError = errorMessage(error);
		}
	});

	async function unsuspend(card: FlashCard) {
		if (!store) return;
		try {
			await setSuspended({ store, card, suspended: false, now: systemClock.now() });
			await refresh();
		} catch (error) {
			storeError = errorMessage(error);
		}
	}
</script>

<svelte:head>
	<title>{data.deck.topic} – German Review</title>
</svelte:head>

<h1>{data.deck.topic}</h1>
<p>Level {data.deck.level}</p>

<p class="actions"><a href={resolve('/flashcards/[deck]/study', { deck: slug })}>Study</a></p>
<p class="actions">
	<a href={resolve('/flashcards/[deck]/gender', { deck: slug })}>Gender drill</a>
</p>

{#if storeError}
	<p role="alert">Progress storage is unavailable: {storeError}</p>
{/if}

{#if suspended.length > 0}
	<h2>Suspended</h2>
	<ul>
		{#each suspended as card (card.key)}
			<li>
				{card.direction === 'forms' ? `${card.front} (verb forms)` : card.front}
				<button type="button" class="secondary" onclick={() => unsuspend(card)}>Unsuspend</button>
			</li>
		{/each}
	</ul>
{/if}
