<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import content from 'virtual:content';
	import { deckSlug } from '#lib/flashcards/decks.ts';
	import { plural } from '#lib/plural.ts';
	import { buildReviewQueue } from '#lib/review/queue.ts';
	import { weakSpots } from '#lib/review/weak-spots.ts';
	import { LEVELS, type Level } from '#lib/levels.ts';
	import { errorMessage } from '#lib/error-message.ts';
	import { getProgressStore } from '#lib/progress/browser.ts';
	import { extraToday } from '#lib/scheduling/allowance.ts';
	import { unreadableScheduleCount } from '#lib/scheduling/schedule.ts';
	import { studyCounts, type StudyCounts } from '#lib/stats/due.ts';
	import { reviewForecast, type Forecast } from '#lib/stats/forecast.ts';
	import { levelProgress, type LevelProgress } from '#lib/stats/progress.ts';
	import { currentStreak } from '#lib/stats/streak.ts';
	import { systemClock } from '#lib/time/clock.ts';
	import { dayLabel } from '#lib/time/day.ts';

	interface Summary {
		progress: LevelProgress;
		counts: StudyCounts;
	}

	let loaded = $state(false);
	let streak = $state(0);
	let summary = $state<Summary | null>(null);
	let storeError = $state<string | null>(null);
	let storedLevel = $state<Level | null>(null);
	let unreadable = $state(0);
	let reviewDue = $state(0);
	let weak = $state(0);
	let forecast = $state<Forecast | null>(null);

	onMount(async () => {
		try {
			const store = await getProgressStore();
			const [level, records, log, allowance, limits, skipped] = await Promise.all([
				store.getLevel(),
				store.listRecords(),
				store.listReviewLog(),
				store.getAllowance(),
				store.getLimits(),
				store.countSkippedRecords()
			]);
			unreadable = skipped + unreadableScheduleCount(records);
			storedLevel = level;
			const now = systemClock.now();
			streak = currentStreak(log, now);
			reviewDue = buildReviewQueue({ content, records, now }).length;
			weak = weakSpots({ content, records, log, now }).length;
			forecast = reviewForecast({ content, records, now });
			if (level !== null) {
				summary = {
					progress: levelProgress({ content, level, records }),
					counts: studyCounts({
						content,
						level,
						records,
						log,
						now,
						limits,
						extra: extraToday(allowance, now)
					})
				};
			}
		} catch (error) {
			storeError = errorMessage(error);
		}
		loaded = true;
	});

	const comingUp = $derived(
		forecast !== null && (forecast.laterToday > 0 || forecast.days.some(({ count }) => count > 0))
	);
	const unreadableText = $derived(
		unreadable === 1
			? '1 saved item could not be read and was treated as new.'
			: `${unreadable} saved items could not be read and were treated as new.`
	);
	const streakText = $derived(`Streak: ${streak} ${streak === 1 ? 'day' : 'days'}`);
</script>

<svelte:head>
	<title>German Review</title>
</svelte:head>

<h1>German Review</h1>

<ul class="levels" role="list">
	{#each LEVELS as level (level)}
		<li aria-current={level === storedLevel ? 'true' : undefined}>{level}</li>
	{/each}
</ul>

{#if storeError}
	<p role="alert">Progress storage is unavailable: {storeError}</p>
{:else if loaded}
	<div data-testid="dashboard">
		<div class="progress">
			<p data-testid="streak">{streakText}</p>
			{#if summary}
				<p data-testid="flashcards-progress">
					Flashcards: {summary.progress.cards.started} of {plural(
						summary.progress.cards.total,
						'card'
					)} started,
					{summary.progress.cards.learned} learned,
					{summary.counts.cards} to study
				</p>
				<p data-testid="grammar-progress">
					Grammar: {summary.progress.points.started} of {plural(
						summary.progress.points.total,
						'point'
					)} started,
					{summary.progress.points.learned} learned,
					{summary.counts.points} to study
				</p>
			{/if}
		</div>
		{#if reviewDue > 0}
			<p class="actions"><a href={resolve('/review')}>Review {reviewDue} due</a></p>
		{/if}
		{#if weak > 0}
			<p class="actions"><a href={resolve('/weak-spots')}>{plural(weak, 'weak spot')}</a></p>
		{/if}
		{#if summary}
			{@const { counts } = summary}
			{#if counts.firstDeck}
				<p class="actions">
					<a href={resolve('/flashcards/[deck]/study', { deck: deckSlug(counts.firstDeck.deck) })}>
						Study {plural(counts.firstDeck.cards, 'card')}
					</a>
				</p>
			{:else}
				<p class="status">Nothing to study</p>
			{/if}
			{#if counts.points > 0}
				<p class="actions">
					<a href={resolve('/grammar/practice')}>Practise {plural(counts.points, 'point')}</a>
				</p>
			{:else}
				<p class="status">Nothing to practise</p>
			{/if}
		{:else}
			<p class="status">Choose a level to see your progress</p>
		{/if}
		{#if unreadable > 0}
			<p class="status">{unreadableText}</p>
		{/if}
	</div>
{/if}

<p class="actions"><a href={resolve('/flashcards')}>Flashcards</a></p>
<p class="actions"><a href={resolve('/grammar')}>Grammar</a></p>
<p class="actions"><a href={resolve('/search')}>Search</a></p>
<p class="actions"><a href={resolve('/settings')}>Settings</a></p>

{#if loaded && !storeError && forecast}
	<div class="forecast">
		{#if comingUp}
			<table>
				<caption>Coming up in the next 7 days</caption>
				<tbody>
					{#if forecast.laterToday > 0}
						<tr>
							<th scope="row">Later today</th>
							<td>{forecast.laterToday}</td>
						</tr>
					{/if}
					{#each forecast.days as { day, count } (day)}
						<tr>
							<th scope="row">{dayLabel(day)}</th>
							<td>{count}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{:else}
			<p>Nothing more due in the next 7 days</p>
		{/if}
	</div>
{/if}
