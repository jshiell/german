<script lang="ts">
	import { focusOnMount } from '#lib/focus.ts';
	import GermanText from '#lib/glossary/GermanText.svelte';
	import { cardDetails, type FlashCard } from '#lib/flashcards/cards.ts';
	import { markTyped, typedAvailable } from '#lib/flashcards/typed.ts';
	import { autoGrade } from '#lib/marking/grade.ts';
	import Feedback from '#lib/marking/Feedback.svelte';
	import type { MarkResult } from '#lib/marking/mark.ts';
	import type { GradeName } from '#lib/scheduling/scheduler.ts';

	let {
		card,
		typed = $bindable(),
		grade: save,
		suspend: saveSuspended,
		advance
	}: {
		card: FlashCard;
		/** Whether to type the answer; the parent holds it, so it outlives this component. */
		typed: boolean;
		/** Saves a grade; returns nothing if it was not saved. */
		grade: (grade: GradeName) => Promise<object | undefined>;
		suspend: () => Promise<boolean>;
		advance: () => void;
	} = $props();

	let revealed = $state(false);
	let typedAnswer = $state('');
	let feedback = $state<{ result: MarkResult; answer: string } | null>(null);

	const GRADES: { grade: GradeName; label: string }[] = [
		{ grade: 'again', label: 'Again' },
		{ grade: 'hard', label: 'Hard' },
		{ grade: 'good', label: 'Good' },
		{ grade: 'easy', label: 'Easy' }
	];

	// A repeated card does not remount this component, so it starts over here.
	function next() {
		advance();
		revealed = false;
		typedAnswer = '';
		feedback = null;
	}

	async function grade(chosen: GradeName) {
		if (await save(chosen)) next();
	}

	async function suspend() {
		if (await saveSuspended()) next();
	}

	async function checkTyped(event: SubmitEvent) {
		event.preventDefault();
		const given = typedAnswer;
		const result = markTyped(card, given);
		if (await save(autoGrade(result))) feedback = { result, answer: given };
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
