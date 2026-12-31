<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { resolve } from '$app/paths';
	import content from 'virtual:content';
	import { deckSlug, deckTitle } from '#lib/flashcards/decks.ts';
	import { plural } from '#lib/plural.ts';
	import { ignoreRepeatedEnter, refocusAfter } from '#lib/focus.ts';
	import { buildReviewQueue } from '#lib/review/queue.ts';
	import { weakSpots } from '#lib/review/weak-spots.ts';
	import { errorMessage } from '#lib/error-message.ts';
	import { LEVELS, type Level } from '#lib/levels.ts';
	import { getProgressStore } from '#lib/progress/browser.ts';
	import { requestPersistence } from '#lib/progress/persistence.ts';
	import { createReloader } from '#lib/reloader.svelte.ts';
	import { syncer } from '#lib/sync/browser.ts';
	import SaveError from '#lib/study/SaveError.svelte';
	import { extraToday, grantMore, type Extra } from '#lib/scheduling/allowance.ts';
	import { unreadableScheduleCount } from '#lib/scheduling/schedule.ts';
	import { moreLabel, moreToOffer, studyCounts, type StudyCounts } from '#lib/stats/due.ts';
	import { reviewForecast } from '#lib/stats/forecast.ts';
	import { levelProgress, type LevelProgress } from '#lib/stats/progress.ts';
	import { currentStreak } from '#lib/stats/streak.ts';
	import { systemClock } from '#lib/time/clock.ts';
	import { dayLabel } from '#lib/time/day.ts';

	interface Summary {
		progress: LevelProgress;
		counts: StudyCounts;
	}

	async function read() {
		const store = await getProgressStore();
		const [level, records, log, allowance, limits, skipped] = await Promise.all([
			store.getLevel(),
			store.listRecords(),
			store.listReviewLog(),
			store.getAllowance(),
			store.getLimits(),
			store.countSkippedRecords()
		]);
		const now = systemClock.now();
		let summary: Summary | null = null;
		let more: Extra | null = null;
		const reviewDue = buildReviewQueue({ content, records, now }).length;
		if (level !== null) {
			const input = {
				content,
				level,
				records,
				log,
				now,
				limits,
				extra: extraToday(allowance, now)
			};
			summary = {
				progress: levelProgress({ content, level, records }),
				counts: studyCounts(input)
			};
			const { cards, points } = summary.counts;
			if (cards === 0 && points === 0 && reviewDue === 0) more = moreToOffer(input);
		}
		return {
			storedLevel: level,
			summary,
			more,
			unreadable: skipped + unreadableScheduleCount(records),
			streak: currentStreak(log, now),
			reviewDue,
			weak: weakSpots({ content, records, log, now }).length,
			forecast: reviewForecast({ content, records, now })
		};
	}

	const home = createReloader(read);
	onMount(() => {
		void home.load();
		return syncer.onMerged(() => void home.load());
	});

	let saveError = $state<string | null>(null);

	// The latest press still being saved.
	let saving: { level: Level } | null = null;

	async function choose(level: Level) {
		saveError = null;
		moreError = null;
		// A re-save would be dated now, and could override a newer choice made on another device.
		if (level === (saving?.level ?? storedLevel)) return;
		const mine = (saving = { level });
		try {
			await (await getProgressStore()).setLevel(level);
			// An earlier press may have failed since this one cleared the message.
			saveError = null;
			// Settings asks too, but someone who chooses here may never open it.
			void requestPersistence(navigator.storage);
			await home.load();
		} catch (error) {
			saveError = errorMessage(error);
		} finally {
			if (saving === mine) saving = null;
		}
	}

	let morePending = $state(false);
	let moreError = $state<string | null>(null);
	let studyLink = $state<HTMLAnchorElement>();
	let practiseLink = $state<HTMLAnchorElement>();

	/** The button goes once its items are pending: focus the first link to them. */
	async function focusStudyLink() {
		await tick();
		if (document.activeElement === document.body) (studyLink ?? practiseLink)?.focus();
	}

	/** Adds the offered steps to today’s allowance, in one write. */
	async function studyMore(offer: Extra) {
		morePending = true;
		moreError = null;
		try {
			const store = await getProgressStore();
			const stored = await store.getAllowance();
			const now = systemClock.now();
			const withCards = grantMore(stored, 'cards', offer.cards, now);
			await store.setAllowance(grantMore(withCards, 'points', offer.points, now));
			await home.load();
			await focusStudyLink();
		} catch (error) {
			moreError = errorMessage(error);
		} finally {
			morePending = false;
		}
	}

	const loaded = $derived(home.value !== null || home.error !== null);
	const storeError = $derived(home.error);
	const storedLevel = $derived(home.value?.storedLevel ?? null);
	const summary = $derived(home.value?.summary ?? null);
	const more = $derived(home.value?.more ?? null);
	const unreadable = $derived(home.value?.unreadable ?? 0);
	const streak = $derived(home.value?.streak ?? 0);
	const reviewDue = $derived(home.value?.reviewDue ?? 0);
	const weak = $derived(home.value?.weak ?? 0);
	const forecast = $derived(home.value?.forecast ?? null);

	const comingUp = $derived(forecast !== null && forecast.days.some(({ count }) => count > 0));
	const unreadableText = $derived(
		unreadable === 1
			? '1 saved item could not be read and was treated as new.'
			: `${unreadable} saved items could not be read and were treated as new.`
	);
	const streakText = $derived(`Streak: ${streak} ${streak === 1 ? 'day' : 'days'}`);
</script>

<svelte:window onkeydown={ignoreRepeatedEnter} />

<!-- A page left open would otherwise keep yesterday's counts and streak. -->
<svelte:document onvisibilitychange={() => void home.load()} />

<svelte:head>
	<title>German Review</title>
</svelte:head>

<h1>German Review</h1>

<ul class="levels" role="list" aria-label="Your level">
	{#each LEVELS as level (level)}
		<li>
			<button
				type="button"
				class="secondary"
				aria-pressed={level === storedLevel}
				disabled={home.value === null}
				onclick={() => choose(level)}
			>
				{level}
			</button>
		</li>
	{/each}
</ul>

{#if saveError}
	<p role="alert">Level not saved: {saveError}</p>
{/if}

{#if home.value !== null && storedLevel === null}
	<p class="status">
		Pick your level above to start. You then get German flashcards and grammar practice to do each
		day.
	</p>
{/if}

{#if storeError}
	<p role="alert">Progress storage is unavailable: {storeError}</p>
{:else if loaded}
	<div data-testid="dashboard">
		<p class="muted" data-testid="streak">{streakText}</p>
		{#if summary}
			<div class="progress">
				<p data-testid="flashcards-progress" class:pending={summary.counts.cards > 0}>
					Flashcards: {summary.progress.cards.started} of {plural(
						summary.progress.cards.total,
						'card'
					)} started,
					{summary.progress.cards.learned} learned,
					{summary.counts.cards} to study
				</p>
				<p data-testid="grammar-progress" class:pending={summary.counts.points > 0}>
					Grammar: {summary.progress.points.started} of {plural(
						summary.progress.points.total,
						'point'
					)} started,
					{summary.progress.points.learned} learned,
					{summary.counts.points} to study
				</p>
			</div>
		{/if}
		{#if reviewDue > 0}
			<p class="actions pending"><a href={resolve('/review')}>Review {reviewDue} due</a></p>
		{/if}
		{#if weak > 0}
			<p class="actions"><a href={resolve('/weak-spots')}>{plural(weak, 'weak spot')}</a></p>
		{/if}
		{#if summary}
			{@const { counts } = summary}
			{#if counts.firstDeck}
				<p class="actions pending">
					<a
						bind:this={studyLink}
						href={resolve('/flashcards/[deck]/study', { deck: deckSlug(counts.firstDeck.deck) })}
					>
						Study {plural(counts.firstDeck.cards, 'card')} in {deckTitle(counts.firstDeck.deck)}
					</a>
				</p>
			{:else}
				<p class="status">Nothing to study</p>
			{/if}
			{#if counts.points > 0}
				<p class="actions pending">
					<a bind:this={practiseLink} href={resolve('/grammar/practice')}>
						Practise {plural(counts.points, 'point')}
					</a>
				</p>
			{:else}
				<p class="status">Nothing to practise</p>
			{/if}
		{/if}
		{#if more && (more.cards > 0 || more.points > 0)}
			<button
				type="button"
				class="secondary"
				use:refocusAfter={morePending}
				disabled={morePending}
				onclick={() => studyMore(more)}
			>
				{moreLabel(more)}
			</button>
			<SaveError message={moreError} />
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
					{#each forecast.days as { day, count } (day)}
						<tr class:muted={count === 0}>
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
