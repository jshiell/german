<script lang="ts">
	import { deckTitle } from '#lib/flashcards/decks.ts';
	import { onMount } from 'svelte';
	import SessionDone from '#lib/SessionDone.svelte';
	import CardExercise from '#lib/flashcards/CardExercise.svelte';
	import { cardsForDeck, type FlashCard } from '#lib/flashcards/cards.ts';
	import { buildQueue } from '#lib/flashcards/queue.ts';
	import { markWordKnown, reviewCard, setSuspended } from '#lib/flashcards/review.ts';
	import { currentItem, summary } from '#lib/study/session.ts';
	import { plural } from '#lib/plural.ts';
	import { CARDS_STEP } from '#lib/scheduling/allowance.ts';
	import { createStudySession } from '#lib/study/study-session.svelte.ts';
	import SaveError from '#lib/study/SaveError.svelte';

	let { data } = $props();

	const study = createStudySession<FlashCard>({
		kind: 'cards',
		step: CARDS_STEP,
		review: ({ item, ...rest }) => reviewCard({ card: item, ...rest }),
		suspend: ({ store, item, now }) => setSuspended({ store, card: item, suspended: true, now }),
		markKnown: ({ item, ...rest }) =>
			markWordKnown({ card: item, cards: cardsForDeck(data.deck), ...rest }),
		queueFor: (input) => buildQueue({ cards: cardsForDeck(data.deck), ...input })
	});
	let typed = $state(false);
	let listen = $state(false);

	const card = $derived(study.session ? currentItem(study.session) : undefined);
	const cardsLeft = $derived(study.session?.queue.length ?? 0);

	onMount(() => study.start());
</script>

<svelte:head>
	<title>Study {deckTitle(data.deck)} – German Review</title>
</svelte:head>

<h1>Study {deckTitle(data.deck)}</h1>

<SaveError message={study.saveError} />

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
	<CardExercise
		{card}
		bind:typed
		bind:listen
		grade={study.grade}
		suspend={study.suspend}
		markKnown={study.isNew(card.key) ? study.markKnown : undefined}
		advance={study.advance}
	/>
{/if}
