<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import content from 'virtual:content';
	import type { GrammarPoint } from '#lib/content/schema.ts';
	import { pointsForLevel } from '#lib/grammar/points.ts';
	import type { Level } from '#lib/levels.ts';
	import { errorMessage } from '#lib/error-message.ts';
	import { getProgressStore } from '#lib/progress/browser.ts';

	let loaded = $state(false);
	let level = $state<Level | null>(null);
	let points = $state<GrammarPoint[]>([]);
	let storeError = $state<string | null>(null);

	onMount(async () => {
		try {
			const store = await getProgressStore();
			level = await store.getLevel();
			points = level ? pointsForLevel(content, level) : [];
		} catch (error) {
			storeError = errorMessage(error);
		}
		loaded = true;
	});
</script>

<svelte:head>
	<title>Grammar – German Review</title>
</svelte:head>

<h1>Grammar</h1>

{#if storeError}
	<p role="alert">Progress storage is unavailable: {storeError}</p>
{:else if loaded && level === null}
	<p class="status">
		Choose your level in <a href={resolve('/settings')}>Settings</a> to see grammar points.
	</p>
{:else if loaded}
	<h2>Level {level}</h2>
	{#if points.length === 0}
		<p class="status">No grammar points at this level yet.</p>
	{:else}
		<p class="actions"><a href={resolve('/grammar/practice')}>Practise due</a></p>
		<ul class="tiles" role="list">
			{#each points as point (point.id)}
				<li>
					<a href={resolve('/grammar/[point]', { point: point.id })}>{point.title}</a>
				</li>
			{/each}
		</ul>
	{/if}
{/if}
