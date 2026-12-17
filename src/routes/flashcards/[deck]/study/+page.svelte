<script lang="ts">
	import { onMount } from 'svelte';
	import SessionDone from '#lib/SessionDone.svelte';
	import { focusOnMount } from '#lib/focus.ts';
	import { cardDetails, cardsForDeck, type FlashCard } from '#lib/flashcards/cards.ts';
	import { buildQueue } from '#lib/flashcards/queue.ts';
	import { reviewCard, setSuspended } from '#lib/flashcards/review.ts';
	import {
		answer,
		currentCard,
		removeCurrent,
		startSession,
		summary,
		type Session
	} from '#lib/flashcards/session.ts';
	import { markTyped, autoGrade, typedAvailable } from '#lib/flashcards/typed.ts';
	import { plural } from '#lib/plural.ts';
	import { ruleText } from '#lib/marking/rule-text.ts';
	import WrongTyped from '#lib/marking/WrongTyped.svelte';
	import type { MarkResult } from '#lib/marking/mark.ts';
	import { getProgressStore } from '#lib/progress/browser.ts';
	import type { ProgressStore } from '#lib/progress/store.ts';
	import {
		CARDS_STEP,
		extraToday,
		grantMore,
		moreAvailable,
		type Allowance
	} from '#lib/scheduling/allowance.ts';
	import { createScheduler, type GradeName, type Scheduler } from '#lib/scheduling/scheduler.ts';
	import { systemClock } from '#lib/time/clock.ts';

	let { data } = $props();

	let session = $state<Session<FlashCard> | null>(null);
	let revealed = $state(false);
	let typed = $state(false);
	let typedAnswer = $state('');
	let feedback = $state<{ result: MarkResult; answer: string; next: Session<FlashCard> } | null>(
		null
	);
	let allowance: Allowance | null = null;
	let moreAvailableNow = $state(false);
	let moreIsPending = $state(false);
	let storeError = $state<string | null>(null);
	let store: ProgressStore | undefined;
	let scheduler: Scheduler | undefined;

	const card = $derived(session ? currentCard(session) : undefined);
	const cardsLeft = $derived(session?.queue.length ?? 0);

	onMount(async () => {
		try {
			store = await getProgressStore();
			scheduler = await createScheduler();
			await load();
		} catch (error) {
			storeError = error instanceof Error ? error.message : String(error);
		}
	});

	/** Builds a fresh session from what is stored, including today's extra allowance. */
	async function load() {
		if (!store) return;
		const [records, log, stored] = await Promise.all([
			store.listRecords(),
			store.listReviewLog(),
			store.getAllowance()
		]);
		const now = systemClock.now();
		const cards = cardsForDeck(data.deck);
		const queueWith = (extra: number) => buildQueue({ cards, records, log, now, extra });
		const extra = extraToday(stored, now).cards;
		allowance = stored;
		moreAvailableNow = moreAvailable(queueWith, extra, CARDS_STEP);
		session = startSession(queueWith(extra));
	}

	async function studyMore() {
		if (!store || moreIsPending) return;
		moreIsPending = true;
		try {
			await store.setAllowance(grantMore(allowance, 'cards', CARDS_STEP, systemClock.now()));
			await load();
		} catch (error) {
			storeError = error instanceof Error ? error.message : String(error);
		} finally {
			moreIsPending = false;
		}
	}

	const GRADES: { grade: GradeName; label: string }[] = [
		{ grade: 'again', label: 'Again' },
		{ grade: 'hard', label: 'Hard' },
		{ grade: 'good', label: 'Good' },
		{ grade: 'easy', label: 'Easy' }
	];

	/** Saves the review and returns the session after it, or undefined if saving failed. */
	async function save(chosen: GradeName): Promise<Session<FlashCard> | undefined> {
		if (!session || !card || !store || !scheduler) return undefined;
		const now = systemClock.now();
		try {
			const { dueAt } = await reviewCard({ scheduler, store, card, grade: chosen, now });
			return answer(session, chosen, dueAt, now);
		} catch (error) {
			storeError = error instanceof Error ? error.message : String(error);
			return undefined;
		}
	}

	function advance(next: Session<FlashCard>) {
		session = next;
		revealed = false;
		typedAnswer = '';
		feedback = null;
	}

	async function grade(chosen: GradeName) {
		const next = await save(chosen);
		if (next) advance(next);
	}

	async function suspend() {
		if (!session || !card || !store) return;
		try {
			await setSuspended({ store, card, suspended: true, now: systemClock.now() });
			advance(removeCurrent(session));
		} catch (error) {
			storeError = error instanceof Error ? error.message : String(error);
		}
	}

	async function checkTyped(event: SubmitEvent) {
		event.preventDefault();
		if (!card) return;
		const result = markTyped(card, typedAnswer);
		const next = await save(autoGrade(result));
		if (next) feedback = { result, answer: typedAnswer, next };
	}
</script>

{#snippet details(shown: FlashCard)}
	{@const { example, pluralForm } = cardDetails(shown.word)}
	<div data-testid="details">
		<p lang="de" data-testid="example-de">{example.de}</p>
		<p class="muted" data-testid="example-en">{example.en}</p>
		{#if pluralForm}
			<p lang="de" data-testid="plural">Plural: {pluralForm}</p>
		{/if}
	</div>
{/snippet}

<svelte:head>
	<title>Study {data.deck.topic} – German Review</title>
</svelte:head>

<h1>Study {data.deck.topic}</h1>

{#if storeError}
	<p role="alert">Progress storage is unavailable: {storeError}</p>
{:else if session && !card}
	<SessionDone
		result={summary(session)}
		emptyText="Nothing to study"
		more={moreAvailableNow
			? { label: `Study more (up to ${CARDS_STEP})`, pending: moreIsPending, onclick: studyMore }
			: undefined}
	/>
{:else if card}
	<p class="muted" data-testid="progress">{plural(cardsLeft, 'card')} left</p>
	<p id="card-front" class="prompt" data-testid="front">{card.front}</p>
	<div role="status">
		{#if feedback}
			<p class="feedback" data-testid="feedback">
				{#if feedback.result.outcome === 'wrong'}
					<WrongTyped answer={feedback.answer} expected={feedback.result.expected} />
				{:else if feedback.result.outcome === 'accepted-with-note'}
					Correct, written with {feedback.result.rules.map(ruleText).join(', ')}. Expected {feedback
						.result.expected}
				{:else}
					Correct
				{/if}
			</p>
		{/if}
	</div>
	{#if feedback}
		{@render details(card)}
		<button type="button" use:focusOnMount onclick={() => feedback && advance(feedback.next)}>
			Next
		</button>
	{:else if typed && typedAvailable(card)}
		<form onsubmit={checkTyped}>
			<label>
				Answer
				<input
					bind:value={typedAnswer}
					autocomplete="off"
					aria-describedby="card-front"
					use:focusOnMount
				/>
			</label>
			<button type="submit">Check</button>
		</form>
	{:else if revealed}
		<p id="card-back" class="answer" data-testid="back">{card.back}</p>
		{@render details(card)}
		<div class="grades" role="group" aria-label="Grade">
			{#each GRADES as { grade: name, label } (name)}
				<button
					type="button"
					aria-describedby="card-back"
					use:focusOnMount={name === 'good'}
					onclick={() => grade(name)}
				>
					{label}
				</button>
			{/each}
		</div>
	{:else}
		<button
			type="button"
			aria-describedby="card-front"
			use:focusOnMount
			onclick={() => (revealed = true)}
		>
			Reveal
		</button>
	{/if}
	{#if !feedback}
		<button type="button" class="secondary" onclick={suspend}>Suspend</button>
	{/if}
	{#if typedAvailable(card) && !feedback && !revealed}
		<label><input type="checkbox" bind:checked={typed} /> Typed</label>
	{/if}
{/if}
