<script lang="ts">
	import { ARTICLES, checkGender, genderPrompts } from '#lib/flashcards/gender.ts';
	import type { ChoiceResult } from '#lib/marking/mark.ts';

	let { data } = $props();

	const prompts = $derived(genderPrompts(data.deck));
	let position = $state(0);
	let result = $state<ChoiceResult | null>(null);

	const prompt = $derived(prompts[position]);
</script>

<svelte:head>
	<title>Gender drill {data.deck.topic} – German Review</title>
</svelte:head>

<h1>Gender drill {data.deck.topic}</h1>

{#if prompts.length === 0}
	<p>No nouns in this deck.</p>
{:else if prompt}
	<p data-testid="lemma">{prompt.lemma}</p>
	{#if result}
		<p data-testid="feedback">
			{result.outcome === 'correct' ? 'Correct' : `Wrong. Expected ${result.expected}`}
		</p>
		<button
			type="button"
			onclick={() => {
				position += 1;
				result = null;
			}}
		>
			Next
		</button>
	{:else}
		<div role="group" aria-label="Article">
			{#each ARTICLES as article (article)}
				<button type="button" onclick={() => (result = checkGender(prompt, article))}>
					{article}
				</button>
			{/each}
		</div>
	{/if}
{:else}
	<h2>Drill complete</h2>
{/if}
