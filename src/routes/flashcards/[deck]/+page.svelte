<script lang="ts">
	import { resolve } from '$app/paths';
	import { deckSlug } from '#lib/flashcards/decks.ts';

	let { data } = $props();
	const slug = $derived(deckSlug(data.deck));
</script>

<h1>{data.deck.topic}</h1>
<p>Level {data.deck.level}</p>

<p><a href={resolve('/flashcards/[deck]/study', { deck: slug })}>Study</a></p>
<p><a href={resolve('/flashcards/[deck]/gender', { deck: slug })}>Gender drill</a></p>
