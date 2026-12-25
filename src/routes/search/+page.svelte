<script module lang="ts">
	import content from 'virtual:content';
	import { createSearch } from '#lib/search/search.ts';

	const search = createSearch(content);
</script>

<script lang="ts">
	import { resolve } from '$app/paths';
	import { focusOnMount } from '#lib/focus.ts';
	import { statusText } from '#lib/search/search.ts';

	let query = $state('');
	const results = $derived(search(query));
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
			bind:value={query}
			autocomplete="off"
			autocapitalize="off"
			autocorrect="off"
			spellcheck="false"
			use:focusOnMount
		/>
	</label>
</form>

<p role="status">{statusText(results)}</p>

{#if results.words.total > 0}
	<h2>Words</h2>
	<ul role="list">
		{#each results.words.items as { word } (word.id)}
			<li lang="de">{word.article} {word.lemma}</li>
		{/each}
	</ul>
{/if}
{#if results.points.total > 0}
	<h2>Grammar points</h2>
	<ul role="list">
		{#each results.points.items as point (point.id)}
			<li>{point.title}</li>
		{/each}
	</ul>
{/if}
