<script lang="ts">
	import { focusOnMount, ignoreRepeatedEnter } from '#lib/focus.ts';
	import GermanText from '#lib/glossary/GermanText.svelte';
	import Runs from '#lib/glossary/Runs.svelte';
	import type { GrammarItem } from '#lib/content/schema.ts';
	import Explanation from '#lib/grammar/Explanation.svelte';
	import { genderNoteRuns } from '#lib/grammar/gender-note.ts';
	import { fillGap, gapGrade, markGap, spokenText } from '#lib/grammar/gap.ts';
	import { choiceOptions } from '#lib/grammar/options.ts';
	import OrderAnswer from '#lib/grammar/OrderAnswer.svelte';
	import { itemFor, optionShift, type PointEntry } from '#lib/grammar/points.ts';
	import AnswerForm from '#lib/marking/AnswerForm.svelte';
	import Feedback from '#lib/marking/Feedback.svelte';
	import type { MarkResult } from '#lib/marking/mark.ts';
	import type { GradeName } from '#lib/scheduling/scheduler.ts';
	import { germanSpeech } from '#lib/speech/german-voice.svelte.ts';
	import SpeakButton from '#lib/speech/SpeakButton.svelte';

	let {
		entry,
		reps,
		grade,
		onreps,
		advance
	}: {
		entry: PointEntry;
		/** Picks the sentence and the option order: the point's review count, or the count practice drew. */
		reps: number;
		/** Takes a grade, saving it if the session saves; returns nothing if that failed. */
		grade: (grade: GradeName) => Promise<{ reps: number } | undefined>;
		/** Takes the review count after a save. */
		onreps: (key: string, reps: number) => void;
		advance: () => void;
	} = $props();

	const speech = germanSpeech();
	let typedAnswer = $state('');
	/** A wrong typed or built answer stays unsaved until it is moved on from, so it can still be overridden. */
	let feedback = $state<{
		result: MarkResult;
		answer: string;
		item: GrammarItem;
		saved: boolean;
	} | null>(null);

	const item = $derived(itemFor(entry.point, reps));

	async function check(given: string) {
		const { key } = entry;
		const answered = item;
		const result = markGap(answered, given);
		if (answered.type !== 'choice' && result.outcome === 'wrong') {
			feedback = { result, answer: given, item: answered, saved: false };
			return;
		}
		const saved = await grade(gapGrade(result));
		if (!saved) return;
		// Both in one block, so the next sentence is never drawn before the feedback.
		onreps(key, saved.reps);
		feedback = { result, answer: given, item: answered, saved: true };
	}

	/** Saves a grade for the answer not yet saved and moves on, if it was saved. */
	async function finish(chosen: GradeName) {
		const { key } = entry;
		const saved = await grade(chosen);
		if (!saved) return;
		// All in one block, so the answered point is never drawn with its next sentence.
		onreps(key, saved.reps);
		next();
	}

	// A repeated point does not remount this component, so it starts over here.
	function next() {
		speech.stop();
		advance();
		typedAnswer = '';
		feedback = null;
	}
</script>

<svelte:window onkeydown={ignoreRepeatedEnter} />

<div role="status">
	{#if feedback}
		<Feedback
			result={feedback.result}
			answer={feedback.answer}
			typed={feedback.item.type === 'typed'}
			built={feedback.item.type === 'order'}
		/>
		{@const note = genderNoteRuns(feedback.item)}
		{#if feedback.result.outcome === 'wrong' && note.length > 0}
			<p data-testid="gender-note"><Runs runs={note} /></p>
		{/if}
	{/if}
</div>
{#if feedback}
	<GermanText
		text={fillGap(feedback.item, feedback.result.expected)}
		gap
		lang="de"
		data-testid="filled"
	/>
	<p data-testid="translation">{feedback.item.translation}</p>
	<details open={feedback.result.outcome === 'wrong'}>
		<summary>Explanation</summary>
		<Explanation text={entry.point.explanation} />
	</details>
	<SpeakButton
		{speech}
		text={spokenText(feedback.item, feedback.result.expected)}
		label="Hear sentence"
	/>
	{@const { result, saved } = feedback}
	<button
		type="button"
		use:focusOnMount
		onclick={() => (saved ? next() : finish(gapGrade(result)))}
	>
		Next
	</button>
	{#if !saved}
		<button type="button" class="secondary" onclick={() => finish('good')}>I was right</button>
	{/if}
{:else if item.type !== 'order'}
	<GermanText
		text={item.sentence}
		gap
		answered={false}
		lang="de"
		id="gap-sentence"
		class="prompt"
		data-testid="sentence"
	/>
	{#if item.type === 'typed'}
		<AnswerForm
			bind:value={typedAnswer}
			describedby="gap-sentence"
			onsubmit={() => check(typedAnswer)}
		/>
	{:else}
		<div class="grades" role="group" aria-label="Options" aria-describedby="gap-sentence">
			{#each choiceOptions(item, optionShift(entry.point, reps)) as option (option)}
				<button type="button" lang="de" onclick={() => check(option)}>{option}</button>
			{/each}
		</div>
	{/if}
{:else}
	<p id="order-prompt" class="prompt" data-testid="order-prompt">{item.translation}</p>
	<OrderAnswer tiles={item.tiles} describedby="order-prompt" onsubmit={check} />
{/if}
