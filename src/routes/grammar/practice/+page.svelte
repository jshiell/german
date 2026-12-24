<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import content from 'virtual:content';
	import GrammarPractice from '#lib/grammar/GrammarPractice.svelte';
	import { pointsForLevel } from '#lib/grammar/points.ts';
	import { buildPointQueue } from '#lib/grammar/queue.ts';
	import type { Level } from '#lib/levels.ts';
	import { POINTS_STEP } from '#lib/scheduling/allowance.ts';
	import { errorMessage } from '#lib/error-message.ts';
	import { getProgressStore } from '#lib/progress/browser.ts';

	let loaded = $state(false);
	let level = $state<Level | null>(null);
	let storeError = $state<string | null>(null);

	onMount(async () => {
		try {
			level = await (await getProgressStore()).getLevel();
		} catch (error) {
			storeError = errorMessage(error);
		}
		loaded = true;
	});
</script>

<svelte:head>
	<title>Grammar practice – German Review</title>
</svelte:head>

<h1>Grammar practice</h1>

{#if storeError}
	<p role="alert">Progress storage is unavailable: {storeError}</p>
{:else if loaded && level === null}
	<p class="status">
		Choose your level in <a href={resolve('/settings')}>Settings</a> to practise grammar.
	</p>
{:else if level !== null}
	<GrammarPractice
		queueFor={({ records, log, now, extra }) =>
			buildPointQueue({ points: pointsForLevel(content, level!), records, log, now, extra })}
		emptyText="Nothing to practise"
		moreStep={POINTS_STEP}
	/>
{/if}
