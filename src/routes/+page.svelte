<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { LEVELS } from '#lib/levels.ts';
	import { getProgressStore } from '#lib/progress/browser.ts';
	import { currentStreak } from '#lib/stats/streak.ts';
	import { systemClock } from '#lib/time/clock.ts';

	let loaded = $state(false);
	let streak = $state(0);
	let storeError = $state<string | null>(null);

	onMount(async () => {
		try {
			const store = await getProgressStore();
			streak = currentStreak(await store.listReviewLog(), systemClock.now());
		} catch (error) {
			storeError = error instanceof Error ? error.message : String(error);
		}
		loaded = true;
	});

	const streakText = $derived(`Streak: ${streak} ${streak === 1 ? 'day' : 'days'}`);
</script>

<h1>German Review</h1>

<ul>
	{#each LEVELS as level (level)}
		<li>{level}</li>
	{/each}
</ul>

{#if storeError}
	<p role="alert">Progress storage is unavailable: {storeError}</p>
{:else if loaded}
	<div data-testid="dashboard">
		<p data-testid="streak">{streakText}</p>
	</div>
{/if}

<p><a href={resolve('/flashcards')}>Flashcards</a></p>
<p><a href={resolve('/grammar')}>Grammar</a></p>
<p><a href={resolve('/settings')}>Settings</a></p>
