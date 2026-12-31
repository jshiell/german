<script lang="ts">
	import { focusOnMount, ignoreRepeatedEnter } from '#lib/focus.ts';
	import GermanText from '#lib/glossary/GermanText.svelte';
	import { cardDetails, spokenWord, type FlashCard } from '#lib/flashcards/cards.ts';
	import FormsAnswerForm from '#lib/flashcards/FormsAnswerForm.svelte';
	import {
		listenAvailable,
		markForms,
		markHeard,
		markTyped,
		typedAvailable
	} from '#lib/flashcards/typed.ts';
	import AnswerForm from '#lib/marking/AnswerForm.svelte';
	import { autoGrade } from '#lib/marking/grade.ts';
	import Feedback from '#lib/marking/Feedback.svelte';
	import type { MarkResult } from '#lib/marking/mark.ts';
	import type { GradeName } from '#lib/scheduling/scheduler.ts';
	import { germanSpeech } from '#lib/speech/german-voice.svelte.ts';
	import SpeakButton from '#lib/speech/SpeakButton.svelte';

	let {
		card,
		typed = $bindable(),
		listen = $bindable(),
		grade: save,
		suspend: saveSuspended,
		markKnown: saveKnown,
		advance
	}: {
		card: FlashCard;
		/** Whether to type the answer; the parent holds it, so it outlives this component. */
		typed: boolean;
		/** Whether to take the German word down by ear; held by the parent, as `typed` is. */
		listen: boolean;
		/** Takes a grade, saving it if the session saves; returns nothing if that failed. */
		grade: (grade: GradeName) => Promise<object | undefined>;
		/** Suspends the card; left out where nothing is saved. */
		suspend?: () => Promise<boolean>;
		/** Marks the word known; given only while the card can be. */
		markKnown?: () => Promise<boolean>;
		advance: () => void;
	} = $props();

	const speech = germanSpeech();
	let revealed = $state(false);
	let typedAnswer = $state('');
	let typedForms = $state(['', '', '']);
	/** Counts the cards moved past; the controls are rebuilt for each, so the new one takes focus. */
	let turn = $state(0);
	const FORM_LABELS = ['Present', 'Past', 'Perfect'];
	/** A wrong answer stays unsaved until it is moved on from, so it can still be overridden. */
	let feedback = $state<{
		lines: Line[];
		grade: GradeName;
		saved: boolean;
	} | null>(null);

	const asksForms = $derived(card.direction === 'forms');
	/** An English prompt must not say the answer before it is out. */
	const germanShown = $derived(card.direction !== 'en-de');
	const answerOut = $derived(revealed || feedback !== null);
	/** One value for the box, the button and the marking, so none shows without a voice. */
	const listening = $derived(listen && listenAvailable(card) && speech.available);
	/** The verb forms card shows the lemma, as a `de-en` card does, so a cue tells them apart. */
	const promptIds = $derived(asksForms ? 'card-cue card-front' : 'card-front');

	type Line = { result: MarkResult; answer: string; label?: string | undefined };

	const GRADES: { grade: GradeName; label: string; hint: string }[] = [
		{ grade: 'again', label: 'Again', hint: 'Forgot' },
		{ grade: 'hard', label: 'Hard', hint: 'Struggled' },
		{ grade: 'good', label: 'Good', hint: 'Knew it' },
		{ grade: 'easy', label: 'Easy', hint: 'No effort' }
	];

	// A repeated card does not remount this component, so it starts over here.
	function next() {
		speech.stop();
		advance();
		turn += 1;
		revealed = false;
		typedAnswer = '';
		typedForms = ['', '', ''];
		feedback = null;
	}

	/** Saves a grade and moves on, if it was saved. */
	async function finish(chosen: GradeName) {
		if (await save(chosen)) next();
	}

	/** When the last Suspend press that counted was made. */
	let suspendedAt = -Infinity;

	/** The button is not rebuilt for the next card, so the rest of a double press is ignored. */
	async function suspend(event: MouseEvent) {
		if (event.timeStamp - suspendedAt < 500) return;
		suspendedAt = event.timeStamp;
		if (await saveSuspended?.()) next();
		// Nothing was suspended, so the next press is a retry and not the rest of a double one.
		else suspendedAt = -Infinity;
	}

	async function markKnown() {
		if (await saveKnown?.()) next();
	}

	async function checkTyped() {
		const given = typedAnswer;
		const result = (listening ? markHeard : markTyped)(card, given);
		await show([{ result, answer: given }], autoGrade(result));
	}

	async function checkForms() {
		const { results, grade: chosen } = markForms(card, typedForms);
		await show(
			results.map((line, i) => ({ ...line, label: FORM_LABELS[i] })),
			chosen
		);
	}

	/** Shows what was marked, saving at once unless it was wrong. */
	async function show(lines: Line[], chosen: GradeName) {
		if (chosen === 'again') feedback = { lines, grade: chosen, saved: false };
		else if (await save(chosen)) feedback = { lines, grade: chosen, saved: true };
	}
</script>

<svelte:window onkeydown={ignoreRepeatedEnter} />

{#snippet hearWord()}
	<SpeakButton {speech} text={spokenWord(card.word)} label="Hear word" />
{/snippet}

{#snippet details(shown: FlashCard)}
	{@const { example, pluralForm } = cardDetails(shown.word)}
	<div data-testid="details">
		<GermanText text={example.de} lang="de" data-testid="example-de" />
		<p class="muted" data-testid="example-en">{example.en}</p>
		{#if pluralForm}
			<GermanText label="Plural: " text={pluralForm} lang="de" data-testid="plural" />
		{/if}
	</div>
	{@render hearWord()}
	<SpeakButton {speech} text={example.de} label="Hear example" />
{/snippet}

{#if asksForms}
	<p id="card-cue" class="muted" data-testid="cue">Verb forms (er/sie/es)</p>
{/if}
{#if card.direction === 'de-en'}
	<GermanText
		text={card.front}
		lang="de"
		clickable={revealed || feedback !== null}
		id="card-front"
		class="prompt"
		data-testid="front"
	/>
{:else}
	<p id="card-front" class="prompt" lang={asksForms ? 'de' : undefined} data-testid="front">
		{card.front}
	</p>
{/if}
<div role="status">
	{#each feedback?.lines ?? [] as line, i (i)}
		<Feedback result={line.result} answer={line.answer} label={line.label} typed />
	{/each}
</div>
{#if (germanShown || listening) && !answerOut}
	{@render hearWord()}
{/if}
{#key turn}
	{#if feedback}
		{@render details(card)}
		{@const { grade: marked, saved } = feedback}
		<button type="button" use:focusOnMount onclick={() => (saved ? next() : finish(marked))}>
			Next
		</button>
		{#if !saved}
			<button type="button" class="secondary" onclick={() => finish('good')}>I was right</button>
		{/if}
	{:else if typed && asksForms}
		<FormsAnswerForm bind:values={typedForms} describedby={promptIds} onsubmit={checkForms} />
	{:else if (typed && typedAvailable(card)) || (listening && !revealed)}
		<AnswerForm bind:value={typedAnswer} describedby="card-front" onsubmit={checkTyped} />
	{:else if revealed}
		{#if card.direction === 'en-de'}
			<GermanText text={card.back} lang="de" id="card-back" class="answer" data-testid="back" />
		{:else}
			<p id="card-back" class="answer" lang={asksForms ? 'de' : undefined} data-testid="back">
				{card.back}
			</p>
		{/if}
		{@render details(card)}
		<div class="grades grade-choices" role="group" aria-label="Grade">
			{#each GRADES as { grade: name, label, hint } (name)}
				<button
					type="button"
					class="grade-{name}"
					aria-describedby="card-back"
					use:focusOnMount={name === 'good'}
					onclick={() => finish(name)}
				>
					{label} <span class="grade-hint">{hint}</span>
				</button>
			{/each}
		</div>
		{#if saveKnown}
			<button type="button" class="secondary" aria-describedby="card-back" onclick={markKnown}>
				I know this
			</button>
		{/if}
	{:else}
		<button
			type="button"
			aria-describedby={promptIds}
			use:focusOnMount
			onclick={() => (revealed = true)}
		>
			Reveal
		</button>
	{/if}
{/key}
{#if typedAvailable(card) && !feedback && !revealed}
	<label><input type="checkbox" bind:checked={typed} /> Typed</label>
{/if}
{#if listenAvailable(card) && speech.available && !feedback && !revealed}
	<label><input type="checkbox" bind:checked={listen} /> Listen</label>
{/if}
{#if saveSuspended && !feedback}
	<div class="card-tools">
		<button type="button" class="secondary" aria-describedby="suspend-note" onclick={suspend}>
			Suspend
		</button>
		<p id="suspend-note" class="muted">
			Takes only this card out of study and review, not the word's other cards. Unsuspend it on its
			deck page.
		</p>
	</div>
{/if}
