<script lang="ts">
	import { resolve } from '$app/paths';
	import Explanation from '#lib/grammar/Explanation.svelte';

	let { data } = $props();
</script>

<svelte:head>
	<title>{data.point.title} – German Review</title>
</svelte:head>

<h1>{data.point.title}</h1>

<Explanation text={data.point.explanation} />

<p class="actions">
	<a href={resolve('/grammar/[point]/practice', { point: data.point.id })}>Practise this point</a>
</p>
