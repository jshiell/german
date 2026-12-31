<script lang="ts">
	import { resolve } from '$app/paths';
	import content from 'virtual:content';
	import { decksForLevel, deckSlug, deckTitle } from '#lib/flashcards/decks.ts';
	import WithLevel from '#lib/WithLevel.svelte';
</script>

<svelte:head>
	<title>Flashcards – German Review</title>
</svelte:head>

<h1>Flashcards</h1>

<WithLevel purpose="see your decks">
	{#snippet children(level)}
		{@const decks = decksForLevel(content, level)}
		<h2>Level {level}</h2>
		{#if decks.length === 0}
			<p class="status">No decks at this level yet.</p>
		{:else}
			<ul class="tiles" role="list">
				{#each decks as deck (deckSlug(deck))}
					<li>
						<a href={resolve('/flashcards/[deck]', { deck: deckSlug(deck) })}>{deckTitle(deck)}</a>
					</li>
				{/each}
			</ul>
		{/if}
	{/snippet}
</WithLevel>
