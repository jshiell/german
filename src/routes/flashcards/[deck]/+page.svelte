<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { resolve } from '$app/paths';
	import { cardsForDeck, type FlashCard } from '#lib/flashcards/cards.ts';
	import { deckTitle, deckSlug } from '#lib/flashcards/decks.ts';
	import { listSuspended, setSuspended } from '#lib/flashcards/review.ts';
	import { errorMessage } from '#lib/error-message.ts';
	import { ignoreRepeatedEnter } from '#lib/focus.ts';
	import { getProgressStore } from '#lib/progress/browser.ts';
	import type { ProgressStore } from '#lib/progress/store.ts';
	import { systemClock } from '#lib/time/clock.ts';

	let { data } = $props();
	const slug = $derived(deckSlug(data.deck));

	let store: ProgressStore | undefined;
	let suspended = $state<FlashCard[]>([]);
	let storeError = $state<string | null>(null);
	let list = $state<HTMLUListElement>();
	let studyLink = $state<HTMLAnchorElement>();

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

	/** Unsuspending removes the pressed button: focus the one now in its place, or the last. */
	async function keepFocusInList(index: number) {
		await tick();
		if (document.activeElement !== document.body) return;
		const buttons = list?.querySelectorAll('button') ?? [];
		(buttons[Math.min(index, buttons.length - 1)] ?? studyLink)?.focus();
	}

	async function unsuspend(card: FlashCard) {
		if (!store) return;
		const index = suspended.findIndex(({ key }) => key === card.key);
		try {
			await setSuspended({ store, card, suspended: false, now: systemClock.now() });
			await refresh();
			await keepFocusInList(index);
		} catch (error) {
			storeError = errorMessage(error);
		}
	}
</script>

<svelte:window onkeydown={ignoreRepeatedEnter} />

<svelte:head>
	<title>{deckTitle(data.deck)} – German Review</title>
</svelte:head>

<h1>{deckTitle(data.deck)}</h1>
<p>Level {data.deck.level}</p>

<p class="actions">
	<a bind:this={studyLink} href={resolve('/flashcards/[deck]/study', { deck: slug })}>Study</a>
</p>
<p class="actions">
	<a href={resolve('/flashcards/[deck]/gender', { deck: slug })}>Gender drill</a>
</p>

{#if storeError}
	<p role="alert">Progress storage is unavailable: {storeError}</p>
{/if}

{#if suspended.length > 0}
	<h2>Suspended</h2>
	<ul bind:this={list}>
		{#each suspended as card (card.key)}
			<li>
				<span id="suspended-{card.key}">
					<span lang={card.direction === 'en-de' ? undefined : 'de'}>{card.front}</span>
					{#if card.direction === 'forms'}(verb forms){/if}
				</span>
				<button
					type="button"
					class="secondary"
					aria-describedby="suspended-{card.key}"
					onclick={() => unsuspend(card)}
				>
					Unsuspend
				</button>
			</li>
		{/each}
	</ul>
{/if}
