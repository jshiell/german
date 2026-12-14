<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import content from 'virtual:content';
	import { deckSlug } from '#lib/flashcards/decks.ts';
	import { plural } from '#lib/plural.ts';
	import { LEVELS } from '#lib/levels.ts';
	import { getProgressStore } from '#lib/progress/browser.ts';
	import { extraToday } from '#lib/scheduling/allowance.ts';
	import { studyCounts, type StudyCounts } from '#lib/stats/due.ts';
	import { levelProgress, type LevelProgress } from '#lib/stats/progress.ts';
	import { currentStreak } from '#lib/stats/streak.ts';
	import { systemClock } from '#lib/time/clock.ts';

	interface Summary {
		progress: LevelProgress;
		counts: StudyCounts;
	}

	let loaded = $state(false);
	let streak = $state(0);
	let summary = $state<Summary | null>(null);
	let storeError = $state<string | null>(null);

	onMount(async () => {
		try {
			const store = await getProgressStore();
			const [level, records, log, allowance] = await Promise.all([
				store.getLevel(),
				store.listRecords(),
				store.listReviewLog(),
				store.getAllowance()
			]);
			const now = systemClock.now();
			streak = currentStreak(log, now);
			if (level !== null) {
				summary = {
					progress: levelProgress({ content, level, records }),
					counts: studyCounts({
						content,
						level,
						records,
						log,
						now,
						extra: extraToday(allowance, now)
					})
				};
			}
		} catch (error) {
			storeError = error instanceof Error ? error.message : String(error);
		}
		loaded = true;
	});

	const streakText = $derived(`Streak: ${streak} ${streak === 1 ? 'day' : 'days'}`);
</script>

<svelte:head>
	<title>German Review</title>
</svelte:head>

<h1>German Review</h1>

<ul class="levels" role="list">
	{#each LEVELS as level (level)}
		<li>{level}</li>
	{/each}
</ul>

{#if storeError}
	<p role="alert">Progress storage is unavailable: {storeError}</p>
{:else if loaded}
	<div data-testid="dashboard">
		<p data-testid="streak">{streakText}</p>
		{#if summary}
			{@const { progress, counts } = summary}
			<p data-testid="flashcards-progress">
				Flashcards: {progress.cards.started} of {plural(progress.cards.total, 'card')} started, {counts.cards}
				to study
			</p>
			{#if counts.firstDeck}
				<p class="actions">
					<a href={resolve('/flashcards/[deck]/study', { deck: deckSlug(counts.firstDeck.deck) })}>
						Study {plural(counts.firstDeck.cards, 'card')}
					</a>
				</p>
			{:else}
				<p>Nothing to study</p>
			{/if}
			<p data-testid="grammar-progress">
				Grammar: {progress.points.started} of {plural(progress.points.total, 'point')} started, {counts.points}
				to study
			</p>
			{#if counts.points > 0}
				<p class="actions">
					<a href={resolve('/grammar/practice')}>Practise {plural(counts.points, 'point')}</a>
				</p>
			{:else}
				<p>Nothing to practise</p>
			{/if}
		{:else}
			<p>Choose a level to see your progress</p>
		{/if}
	</div>
{/if}

<p class="actions"><a href={resolve('/flashcards')}>Flashcards</a></p>
<p class="actions"><a href={resolve('/grammar')}>Grammar</a></p>
<p class="actions"><a href={resolve('/settings')}>Settings</a></p>
