<script lang="ts">
	import { onMount } from 'svelte';
	import { focusOnMount } from '#lib/focus.ts';
	import type { GrammarItem } from '#lib/content/schema.ts';
	import { answer, currentCard, summary, type Session } from '#lib/flashcards/session.ts';
	import Explanation from '#lib/grammar/Explanation.svelte';
	import { genderNote } from '#lib/grammar/gender-note.ts';
	import { fillGap, gapGrade, markGap } from '#lib/grammar/gap.ts';
	import { choiceOptions } from '#lib/grammar/options.ts';
	import { itemFor, type PointEntry } from '#lib/grammar/points.ts';
	import { reviewPoint } from '#lib/grammar/review.ts';
	import { ruleText } from '#lib/marking/rule-text.ts';
	import WrongTyped from '#lib/marking/WrongTyped.svelte';
	import type { MarkResult } from '#lib/marking/mark.ts';
	import type { ProgressRecord, ReviewLogEntry } from '#lib/progress/schema.ts';
	import { parseSchedule } from '#lib/scheduling/schedule.ts';
	import { createStudySession } from '#lib/study/study-session.svelte.ts';
	import { systemClock } from '#lib/time/clock.ts';
	import SessionDone from '#lib/SessionDone.svelte';

	let {
		queueFor,
		emptyText,
		moreStep
	}: {
		queueFor: (input: {
			records: ProgressRecord[];
			log: ReviewLogEntry[];
			now: number;
			extra: number;
		}) => PointEntry[];
		emptyText: string;
		/** Points added per "more" request; leave out where asking for more makes no sense. */
		moreStep?: number;
	} = $props();

	interface FeedbackState {
		result: MarkResult;
		answer: string;
		item: GrammarItem;
		next: Session<PointEntry>;
	}

	const study = createStudySession<PointEntry>({
		kind: 'points',
		get step() {
			return moreStep;
		},
		queueFor: (input) => queueFor(input)
	});
	// Review counts from the stored records; a save overrides one entry until the next reload.
	let reps = $derived<Record<string, number>>(
		Object.fromEntries(
			study.records.map((record) => [record.key, parseSchedule(record.schedule)?.reps ?? 0])
		)
	);
	let typedAnswer = $state('');
	let feedback = $state<FeedbackState | null>(null);

	const entry = $derived(study.session ? currentCard(study.session) : undefined);
	const item = $derived(entry ? itemFor(entry.point, reps[entry.key] ?? 0) : undefined);

	onMount(() => study.start());

	async function check(given: string) {
		const { session, store, scheduler } = study;
		if (!session || !entry || !item || !store || !scheduler) return;
		const answered = item;
		const result = markGap(answered, given);
		const now = systemClock.now();
		try {
			const saved = await reviewPoint({
				scheduler,
				store,
				point: entry.point,
				grade: gapGrade(result),
				now
			});
			reps = { ...reps, [entry.key]: saved.reps };
			feedback = {
				result,
				answer: given,
				item: answered,
				next: answer(session, gapGrade(result), saved.dueAt, now)
			};
		} catch (error) {
			study.fail(error);
		}
	}

	function checkTyped(event: SubmitEvent) {
		event.preventDefault();
		void check(typedAnswer);
	}

	function advance() {
		if (!feedback) return;
		study.session = feedback.next;
		typedAnswer = '';
		feedback = null;
	}
</script>

{#if study.storeError}
	<p role="alert">Progress storage is unavailable: {study.storeError}</p>
{:else if study.session && !entry}
	<SessionDone
		result={summary(study.session)}
		{emptyText}
		more={study.moreAvailable && moreStep !== undefined
			? {
					label: `Practise more (up to ${moreStep})`,
					pending: study.morePending,
					onclick: study.more
				}
			: undefined}
	/>
{:else if entry && item}
	<div role="status">
		{#if feedback}
			<p class="feedback" data-testid="feedback">
				{#if feedback.result.outcome === 'wrong' && feedback.item.type === 'typed'}
					<WrongTyped answer={feedback.answer} expected={feedback.result.expected} />
				{:else if feedback.result.outcome === 'wrong'}
					Wrong. Expected {feedback.result.expected}
				{:else if feedback.result.outcome === 'accepted-with-note'}
					Correct, written with {feedback.result.rules.map(ruleText).join(', ')}. Expected {feedback
						.result.expected}
				{:else}
					Correct
				{/if}
			</p>
			{#if feedback.result.outcome === 'wrong' && genderNote(feedback.item)}
				<p data-testid="gender-note">{genderNote(feedback.item)}</p>
			{/if}
		{/if}
	</div>
	{#if feedback}
		<p data-testid="filled">{fillGap(feedback.item, feedback.result.expected)}</p>
		<p data-testid="translation">{feedback.item.translation}</p>
		<Explanation text={entry.point.explanation} />
		<button type="button" use:focusOnMount onclick={advance}>Next</button>
	{:else}
		<p id="gap-sentence" class="prompt" data-testid="sentence">{item.sentence}</p>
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
				{#each choiceOptions(item, reps[entry.key] ?? 0) as option (option)}
					<button type="button" onclick={() => check(option)}>{option}</button>
				{/each}
			</div>
		{/if}
	{/if}
{/if}
