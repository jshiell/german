<script module lang="ts">
	import content from 'virtual:content';
	import { createSearch } from '#lib/search/search.ts';

	const search = createSearch(content);
</script>

<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { cardDetails, german, joinedForms, spokenWord } from '#lib/flashcards/cards.ts';
	import { focusOnMount } from '#lib/focus.ts';
	import { definitionRuns } from '#lib/glossary/dictionary.ts';
	import GermanText from '#lib/glossary/GermanText.svelte';
	import Runs from '#lib/glossary/Runs.svelte';
	import { statusText } from '#lib/search/search.ts';
	import { germanSpeech } from '#lib/speech/german-voice.svelte.ts';
	import SpeakButton from '#lib/speech/SpeakButton.svelte';

	const speech = germanSpeech();
	// Kept in the address, so coming back from a result finds the results again.
	let query = $state(page.url.searchParams.get('q') ?? '');
	const results = $derived(search(query));

	// At once, not debounced: a late call could pull the learner back after they followed a link.
	function setQuery(value: string) {
		query = value;
		const url = resolve(value === '' ? '/search' : `/search?q=${encodeURIComponent(value)}`);
		void goto(url, { replace: true, reset: false });
	}
</script>

<svelte:head>
	<title>Search – German Review</title>
</svelte:head>

<p class="actions"><a href={resolve('/')}>Back to home</a></p>

<h1>Search</h1>

<form role="search" onsubmit={(event) => event.preventDefault()}>
	<label>
		Search
		<input
			type="search"
			bind:value={() => query, setQuery}
			autocomplete="off"
			autocapitalize="off"
			autocorrect="off"
			spellcheck="false"
			use:focusOnMount={query === ''}
		/>
	</label>
</form>

<p role="status">{statusText(results)}</p>

{#if results.words.total > 0}
	<h2>Words</h2>
	<ul class="tiles" role="list">
		{#each results.words.items as { word, level, topic } (word.id)}
			{@const { example, pluralForm } = cardDetails(word)}
			{@const headword = `headword-${word.id}`}
			<li>
				<details>
					<summary>
						<span id={headword} lang="de">{german(word)}</span> – {word.gloss}
						<span class="muted">{level}</span>
					</summary>
					{#if pluralForm}
						<GermanText label="Plural: " text={pluralForm} lang="de" data-testid="plural" />
					{/if}
					{#if word.forms}
						<p lang="de" data-testid="forms">{joinedForms(word.forms)}</p>
					{/if}
					<p data-testid="topic">Topic: {topic}</p>
					<GermanText text={example.de} lang="de" data-testid="example-de" />
					<p class="muted" data-testid="example-en">{example.en}</p>
					<SpeakButton {speech} text={spokenWord(word)} label="Hear word" describedby={headword} />
					<SpeakButton {speech} text={example.de} label="Hear example" describedby={headword} />
				</details>
			</li>
		{/each}
	</ul>
{/if}
{#if results.definition}
	{@const entry = results.definition}
	<p data-testid="glossary-match">
		<Runs runs={definitionRuns(entry.form, [entry], true)[0]!} />
	</p>
{/if}
{#if results.points.total > 0}
	<h2>Grammar points</h2>
	<ul class="tiles" role="list">
		{#each results.points.items as point (point.id)}
			<li><a href={resolve('/grammar/[point]', { point: point.id })}>{point.title}</a></li>
		{/each}
	</ul>
{/if}
