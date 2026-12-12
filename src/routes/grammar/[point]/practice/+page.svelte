<script lang="ts">
	import GrammarPractice from '#lib/grammar/GrammarPractice.svelte';
	import { pointEntry } from '#lib/grammar/points.ts';

	let { data } = $props();
</script>

<svelte:head>
	<title>Practise {data.point.title} – German Review</title>
</svelte:head>

<h1>Practise {data.point.title}</h1>

<GrammarPractice queueFor={() => [pointEntry(data.point)]} emptyText="Nothing to practise" />
