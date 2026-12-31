<script module lang="ts">
	import type { Allowance } from '#lib/scheduling/allowance.ts';
	import type { Limits } from '#lib/scheduling/limits.ts';
	import type { ProgressRecord, ReviewLogEntry } from '#lib/progress/schema.ts';

	export interface Progress {
		records: ProgressRecord[];
		log: ReviewLogEntry[];
		allowance: Allowance | null;
		limits: Limits;
		/** When this was read. */
		now: number;
	}
</script>

<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { getProgressStore } from '#lib/progress/browser.ts';
	import { createReloader } from '#lib/reloader.svelte.ts';
	import { syncer } from '#lib/sync/browser.ts';
	import { systemClock } from '#lib/time/clock.ts';

	/** `children` gets null if the progress could not be read; this says why. */
	let { children }: { children: Snippet<[Progress | null]> } = $props();

	const progress = createReloader<Progress>(async () => {
		const store = await getProgressStore();
		const [records, log, allowance, limits] = await Promise.all([
			store.listRecords(),
			store.listReviewLog(),
			store.getAllowance(),
			store.getLimits()
		]);
		return { records, log, allowance, limits, now: systemClock.now() };
	});

	onMount(() => {
		void progress.load();
		return syncer.onMerged(() => void progress.load());
	});
</script>

<!-- A page left open would otherwise keep yesterday's notes. -->
<svelte:document onvisibilitychange={() => void progress.load()} />

{#if progress.error}
	<p role="alert">Progress storage is unavailable: {progress.error}</p>
{/if}

{#if progress.value !== null || progress.error}
	{@render children(progress.value)}
{/if}
