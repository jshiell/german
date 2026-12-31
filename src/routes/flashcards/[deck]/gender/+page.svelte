<script lang="ts">
	import { deckTitle } from '#lib/flashcards/decks.ts';
	import { onMount } from 'svelte';
	import { focusOnMount } from '#lib/focus.ts';
	import GermanText from '#lib/glossary/GermanText.svelte';
	import { ARTICLES, type Article } from '#lib/articles.ts';
	import { errorMessage } from '#lib/error-message.ts';
	import {
		afterAnswer,
		checkGender,
		genderKey,
		genderPattern,
		genderPrompts,
		missedFirst,
		type GenderPrompt
	} from '#lib/flashcards/gender.ts';
	import type { ChoiceResult } from '#lib/marking/mark.ts';
	import { getProgressStore } from '#lib/progress/browser.ts';
	import { systemClock } from '#lib/time/clock.ts';

	let { data } = $props();

	const prompts = $derived(genderPrompts(data.deck));
	// The nouns still to be answered right, or null until the log has set their order.
	let queue = $state.raw<GenderPrompt[] | null>(null);
	let result = $state<ChoiceResult | null>(null);
	/** The article pressed for the noun showing. */
	let chosen = $state<Article | null>(null);

	let storeError = $state<string | null>(null);
	/** Nouns answered in this run: only the first answer of each is saved. */
	const answered: string[] = [];

	const prompt = $derived(queue?.[0]);
	const pattern = $derived(prompt && genderPattern(prompt));

	// The root layout remounts the page for another deck.
	onMount(async () => {
		try {
			const store = await getProgressStore();
			queue = missedFirst(prompts, await store.listReviewLog());
		} catch (error) {
			storeError = errorMessage(error);
			queue = prompts;
		}
	});

	async function choose(article: Article) {
		if (result || !prompt) return;
		const at = systemClock.now();
		const { wordId } = prompt;
		result = checkGender(prompt, article);
		chosen = article;
		// Marked before the save: after a failed one, a right repeat must not hide the miss.
		if (answered.includes(wordId)) return;
		answered.push(wordId);
		const grade = result.outcome === 'correct' ? 'good' : 'again';
		try {
			const store = await getProgressStore();
			await store.logReview({ key: genderKey(wordId), at, grade });
			storeError = null;
		} catch (error) {
			storeError = errorMessage(error);
		}
	}

	function next() {
		queue = afterAnswer(queue ?? [], result?.outcome === 'correct');
		result = null;
	}
</script>

<svelte:head>
	<title>Gender drill {deckTitle(data.deck)} – German Review</title>
</svelte:head>

<h1>Gender drill {deckTitle(data.deck)}</h1>

{#if storeError}
	<p role="alert">Progress storage is unavailable: {storeError}</p>
{/if}

{#if prompts.length === 0}
	<p class="status">No nouns in this deck.</p>
{:else if prompt}
	<GermanText
		text={prompt.lemma}
		clickable={result !== null}
		id="gender-lemma"
		lang="de"
		class="prompt"
		data-testid="lemma"
	/>
	<div role="status">
		{#if result}
			<p
				class={['feedback', result.outcome === 'correct' ? 'right' : 'wrong']}
				data-testid="feedback"
			>
				{#if result.outcome === 'correct'}
					Correct
				{:else}
					Wrong. You chose <span lang="de">{chosen}</span>. Expected
					<span lang="de">{result.expected}</span>
				{/if}
			</p>
			{#if pattern}
				<p>
					Nouns ending in <span lang="de">-{pattern.ending}</span> are usually
					<span lang="de">{pattern.article}</span>
				</p>
			{/if}
		{/if}
	</div>
	{#if result}
		<button type="button" use:focusOnMount onclick={next}>Next</button>
	{:else}
		<div class="grades" role="group" aria-label="Article" aria-describedby="gender-lemma">
			{#each ARTICLES as article (article)}
				<button type="button" lang="de" onclick={() => choose(article)}>
					{article}
				</button>
			{/each}
		</div>
	{/if}
{:else if queue}
	<h2 tabindex="-1" use:focusOnMount>Drill complete</h2>
{/if}
