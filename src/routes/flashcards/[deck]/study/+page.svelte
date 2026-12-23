<script lang="ts">
	import { onMount } from 'svelte';
	import SessionDone from '#lib/SessionDone.svelte';
	import { focusOnMount } from '#lib/focus.ts';
	import GermanText from '#lib/glossary/GermanText.svelte';
	import { cardDetails, cardsForDeck, type FlashCard } from '#lib/flashcards/cards.ts';
	import { buildQueue } from '#lib/flashcards/queue.ts';
	import { reviewCard, setSuspended } from '#lib/flashcards/review.ts';
	import { currentItem, removeCurrent, summary } from '#lib/study/session.ts';
	import { markTyped, autoGrade, typedAvailable } from '#lib/flashcards/typed.ts';
	import { plural } from '#lib/plural.ts';
	import Feedback from '#lib/marking/Feedback.svelte';
	import type { MarkResult } from '#lib/marking/mark.ts';
	import { CARDS_STEP } from '#lib/scheduling/allowance.ts';
	import type { GradeName } from '#lib/scheduling/scheduler.ts';
	import { createStudySession } from '#lib/study/study-session.svelte.ts';
	import { systemClock } from '#lib/time/clock.ts';

	let { data } = $props();

	const study = createStudySession<FlashCard>({
		kind: 'cards',
		step: CARDS_STEP,
		review: ({ item, ...rest }) => reviewCard({ card: item, ...rest }),
		queueFor: (input) => buildQueue({ cards: cardsForDeck(data.deck), ...input })
	});
	let revealed = $state(false);
	let typed = $state(false);
	let typedAnswer = $state('');
	let feedback = $state<{ result: MarkResult; answer: string } | null>(null);

	const card = $derived(study.session ? currentItem(study.session) : undefined);
	const cardsLeft = $derived(study.session?.queue.length ?? 0);

	onMount(() => study.start());

	const GRADES: { grade: GradeName; label: string }[] = [
		{ grade: 'again', label: 'Again' },
		{ grade: 'hard', label: 'Hard' },
		{ grade: 'good', label: 'Good' },
		{ grade: 'easy', label: 'Easy' }
	];

	function resetCard() {
		revealed = false;
		typedAnswer = '';
		feedback = null;
	}

	function next() {
		study.advance();
		resetCard();
	}

	async function grade(chosen: GradeName) {
		if (await study.grade(chosen)) next();
	}

	async function suspend() {
		const { session, store } = study;
		if (!session || !card || !store) return;
		try {
			await setSuspended({ store, card, suspended: true, now: systemClock.now() });
			study.session = removeCurrent(session);
			resetCard();
		} catch (error) {
			study.fail(error);
		}
	}

	async function checkTyped(event: SubmitEvent) {
		event.preventDefault();
		if (!card) return;
		const given = typedAnswer;
		const result = markTyped(card, given);
		if (await study.grade(autoGrade(result))) feedback = { result, answer: given };
	}
</script>

{#snippet details(shown: FlashCard)}
	{@const { example, pluralForm } = cardDetails(shown.word)}
	<div data-testid="details">
		<GermanText text={example.de} lang="de" data-testid="example-de" />
		<p class="muted" data-testid="example-en">{example.en}</p>
		{#if pluralForm}
			<GermanText label="Plural: " text={pluralForm} lang="de" data-testid="plural" />
		{/if}
	</div>
{/snippet}

<svelte:head>
	<title>Study {data.deck.topic} – German Review</title>
</svelte:head>

<h1>Study {data.deck.topic}</h1>

{#if study.storeError}
	<p role="alert">Progress storage is unavailable: {study.storeError}</p>
{:else if study.session && !card}
	<SessionDone
		result={summary(study.session)}
		emptyText="Nothing to study"
		more={study.moreAvailable
			? {
					label: `Study more (up to ${CARDS_STEP})`,
					pending: study.morePending,
					onclick: study.more
				}
			: undefined}
	/>
{:else if card}
	<p class="muted" data-testid="progress">{plural(cardsLeft, 'card')} left</p>
	{#if card.direction === 'de-en'}
		<GermanText
			text={card.front}
			clickable={revealed || feedback !== null}
			id="card-front"
			class="prompt"
			data-testid="front"
		/>
	{:else}
		<p id="card-front" class="prompt" data-testid="front">{card.front}</p>
	{/if}
	<div role="status">
		{#if feedback}
			<Feedback result={feedback.result} answer={feedback.answer} typed />
		{/if}
	</div>
	{#if feedback}
		{@render details(card)}
		<button type="button" use:focusOnMount onclick={next}> Next </button>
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
		{#if card.direction === 'en-de'}
			<GermanText text={card.back} id="card-back" class="answer" data-testid="back" />
		{:else}
			<p id="card-back" class="answer" data-testid="back">{card.back}</p>
		{/if}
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
