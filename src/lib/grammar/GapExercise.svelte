<script lang="ts">
	import { focusOnMount } from '#lib/focus.ts';
	import GermanText from '#lib/glossary/GermanText.svelte';
	import type { GrammarItem } from '#lib/content/schema.ts';
	import Explanation from '#lib/grammar/Explanation.svelte';
	import { genderNote } from '#lib/grammar/gender-note.ts';
	import { fillGap, gapGrade, markGap } from '#lib/grammar/gap.ts';
	import { choiceOptions } from '#lib/grammar/options.ts';
	import { itemFor, type PointEntry } from '#lib/grammar/points.ts';
	import Feedback from '#lib/marking/Feedback.svelte';
	import type { MarkResult } from '#lib/marking/mark.ts';
	import type { GradeName } from '#lib/scheduling/scheduler.ts';

	let {
		entry,
		reps,
		grade,
		onreps,
		advance
	}: {
		entry: PointEntry;
		/** Reviews of this point so far, which picks the sentence and the option order. */
		reps: number;
		/** Saves a grade; returns nothing if it was not saved. */
		grade: (grade: GradeName) => Promise<{ reps: number } | undefined>;
		/** Takes the review count after a save. */
		onreps: (key: string, reps: number) => void;
		advance: () => void;
	} = $props();

	let typedAnswer = $state('');
	let feedback = $state<{ result: MarkResult; answer: string; item: GrammarItem } | null>(null);

	const item = $derived(itemFor(entry.point, reps));

	async function check(given: string) {
		const { key } = entry;
		const answered = item;
		const result = markGap(answered, given);
		const saved = await grade(gapGrade(result));
		if (!saved) return;
		// Both in one block, so the next sentence is never drawn before the feedback.
		onreps(key, saved.reps);
		feedback = { result, answer: given, item: answered };
	}

	function checkTyped(event: SubmitEvent) {
		event.preventDefault();
		void check(typedAnswer);
	}

	// A repeated point does not remount this component, so it starts over here.
	function next() {
		advance();
		typedAnswer = '';
		feedback = null;
	}
</script>

<div role="status">
	{#if feedback}
		<Feedback
			result={feedback.result}
			answer={feedback.answer}
			typed={feedback.item.type === 'typed'}
		/>
		{#if feedback.result.outcome === 'wrong' && genderNote(feedback.item)}
			<p data-testid="gender-note">{genderNote(feedback.item)}</p>
		{/if}
	{/if}
</div>
{#if feedback}
	<GermanText text={fillGap(feedback.item, feedback.result.expected)} gap data-testid="filled" />
	<p data-testid="translation">{feedback.item.translation}</p>
	<Explanation text={entry.point.explanation} />
	<button type="button" use:focusOnMount onclick={next}>Next</button>
{:else}
	<GermanText
		text={item.sentence}
		gap
		answered={false}
		id="gap-sentence"
		class="prompt"
		data-testid="sentence"
	/>
	{#if item.type === 'typed'}
		<form onsubmit={checkTyped}>
			<label>
				Answer <input
					bind:value={typedAnswer}
					autocomplete="off"
					aria-describedby="gap-sentence"
					use:focusOnMount
				/>
			</label>
			<button type="submit">Check</button>
		</form>
	{:else}
		<div class="grades" role="group" aria-label="Options" aria-describedby="gap-sentence">
			{#each choiceOptions(item, reps) as option (option)}
				<button type="button" onclick={() => check(option)}>{option}</button>
			{/each}
		</div>
	{/if}
{/if}
