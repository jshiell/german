<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import content from 'virtual:content';
	import type { Deck } from '#lib/content/schema.ts';
	import { decksForLevel, deckSlug } from '#lib/flashcards/decks.ts';
	import type { Level } from '#lib/levels.ts';
	import { errorMessage } from '#lib/error-message.ts';
	import { getProgressStore } from '#lib/progress/browser.ts';

	let loaded = $state(false);
	let level = $state<Level | null>(null);
	let decks = $state<Deck[]>([]);
	let storeError = $state<string | null>(null);

	onMount(async () => {
		try {
			const store = await getProgressStore();
			level = await store.getLevel();
			decks = level ? decksForLevel(content, level) : [];
		} catch (error) {
			storeError = errorMessage(error);
		}
		loaded = true;
	});
</script>

<svelte:head>
	<title>Flashcards – German Review</title>
</svelte:head>

<h1>Flashcards</h1>

{#if storeError}
	<p role="alert">Progress storage is unavailable: {storeError}</p>
{:else if loaded && level === null}
	<p class="status">
		Choose your level in <a href={resolve('/settings')}>Settings</a> to see your decks.
	</p>
{:else if loaded}
	<h2>Level {level}</h2>
	{#if decks.length === 0}
		<p class="status">No decks at this level yet.</p>
	{:else}
		<ul class="tiles" role="list">
			{#each decks as deck (deckSlug(deck))}
				<li>
					<a href={resolve('/flashcards/[deck]', { deck: deckSlug(deck) })}>{deck.topic}</a>
				</li>
			{/each}
		</ul>
	{/if}
{/if}
