<script lang="ts">
	import { resolve } from '$app/paths';

	let { data } = $props();
</script>

<svelte:head>
	<title>{data.point.title} – German Review</title>
</svelte:head>

<h1>{data.point.title}</h1>

<p>{data.point.explanation}</p>

<p class="actions">
	<a href={resolve('/grammar/[point]/practice', { point: data.point.id })}>Practise this point</a>
</p>
