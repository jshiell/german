<script lang="ts">
	import { focusOnMount } from '#lib/focus.ts';
	import GermanText from '#lib/glossary/GermanText.svelte';
	import { ARTICLES } from '#lib/articles.ts';
	import { afterAnswer, checkGender, genderPrompts } from '#lib/flashcards/gender.ts';
	import type { ChoiceResult } from '#lib/marking/mark.ts';

	let { data } = $props();

	const prompts = $derived(genderPrompts(data.deck));
	// The nouns still to be answered right; the root layout remounts the page for another deck.
	let queue = $derived(prompts);
	let result = $state<ChoiceResult | null>(null);

	const prompt = $derived(queue[0]);

	function next() {
		queue = afterAnswer(queue, result?.outcome === 'correct');
		result = null;
	}
</script>

<svelte:head>
	<title>Gender drill {data.deck.topic} – German Review</title>
</svelte:head>

<h1>Gender drill {data.deck.topic}</h1>

{#if prompts.length === 0}
	<p class="status">No nouns in this deck.</p>
{:else if prompt}
	<GermanText
		text={prompt.lemma}
		clickable={result !== null}
		id="gender-lemma"
		class="prompt"
		data-testid="lemma"
	/>
	<div role="status">
		{#if result}
			<p class="feedback" data-testid="feedback">
				{result.outcome === 'correct' ? 'Correct' : `Wrong. Expected ${result.expected}`}
			</p>
		{/if}
	</div>
	{#if result}
		<button type="button" use:focusOnMount onclick={next}>Next</button>
	{:else}
		<div class="grades" role="group" aria-label="Article" aria-describedby="gender-lemma">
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
