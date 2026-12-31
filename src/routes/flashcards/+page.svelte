<script lang="ts">
	import { resolve } from '$app/paths';
	import content from 'virtual:content';
	import { decksForLevel, deckSlug, deckTitle } from '#lib/flashcards/decks.ts';
	import { deckNote } from '#lib/stats/notes.ts';
	import WithProgress from '#lib/WithProgress.svelte';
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
			<WithProgress>
				{#snippet children(progress)}
					<ul class="tiles" role="list">
						{#each decks as deck (deckSlug(deck))}
							{@const note = progress && deckNote({ deck, ...progress })}
							<li>
								<a href={resolve('/flashcards/[deck]', { deck: deckSlug(deck) })}>
									<span>
										{deckTitle(deck)}
										{#if note}<span class="note">{note}</span>{/if}
									</span>
								</a>
							</li>
						{/each}
					</ul>
				{/snippet}
			</WithProgress>
		{/if}
	{/snippet}
</WithLevel>
