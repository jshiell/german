<script lang="ts">
	import { onMount } from 'svelte';
	import { currentItem, summary } from '#lib/study/session.ts';
	import GapExercise from '#lib/grammar/GapExercise.svelte';
	import PointIntro from '#lib/grammar/PointIntro.svelte';
	import { storedReps, type PointEntry } from '#lib/grammar/points.ts';
	import { plural } from '#lib/plural.ts';
	import { reviewPoint } from '#lib/grammar/review.ts';
	import type { ProgressRecord, ReviewLogEntry } from '#lib/progress/schema.ts';
	import { createStudySession } from '#lib/study/study-session.svelte.ts';
	import SaveError from '#lib/study/SaveError.svelte';
	import SessionDone from '#lib/SessionDone.svelte';

	let {
		queueFor,
		emptyText,
		moreStep,
		introduce = false
	}: {
		queueFor: (input: {
			records: ProgressRecord[];
			log: ReviewLogEntry[];
			now: number;
			extra: number;
			newPerDay?: number;
		}) => PointEntry[];
		emptyText: string;
		/** Points added per "more" request; leave out where asking for more makes no sense. */
		moreStep?: number;
		/** Show a new point’s explanation before its first question. */
		introduce?: boolean;
	} = $props();

	const study = createStudySession<PointEntry, { dueAt: number; reps: number }>({
		kind: 'points',
		review: ({ item, ...rest }) => reviewPoint({ point: item.point, ...rest }),
		get step() {
			return moreStep;
		},
		queueFor: (input) => queueFor(input)
	});
	// Review counts from the stored records; a save overrides one entry until the next reload.
	let reps = $derived(storedReps(study.records));

	const entry = $derived(study.session ? currentItem(study.session) : undefined);
	/** Keys whose introduction has been read, as a wrong answer leaves a point new until Next. */
	let started = $state<string[]>([]);
	const introducing = $derived(
		introduce && entry !== undefined && study.isNew(entry.key) && !started.includes(entry.key)
	);

	onMount(() => study.start());
</script>

<SaveError message={study.saveError} />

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
{:else if entry}
	<p class="muted" data-testid="progress">
		{plural(study.session?.queue.length ?? 0, 'point')} left
	</p>
	{#if introducing}
		<PointIntro
			title={entry.point.title}
			explanation={entry.point.explanation}
			onstart={() => (started = [...started, entry.key])}
		/>
	{:else}
		<GapExercise
			{entry}
			reps={reps[entry.key] ?? 0}
			grade={study.grade}
			onreps={(key, count) => (reps = { ...reps, [key]: count })}
			advance={study.advance}
		/>
	{/if}
{/if}
