<script lang="ts">
	import { tick } from 'svelte';
	import type { Action } from 'svelte/action';
	import { resolve } from '$app/paths';
	import { focusOnMount, ignoreRepeatedEnter } from '#lib/focus.ts';
	import type { SessionSummary } from '#lib/study/session.ts';

	/** Offers the next day's-worth step; absent when there is nothing more to offer. */
	export interface More {
		label: string;
		pending: boolean;
		onclick: () => void;
	}

	let { result, emptyText, more }: { result: SessionSummary; emptyText: string; more?: More } =
		$props();

	/** A button loses focus while disabled: give it back if the request leaves it on screen. */
	const refocusAfter: Action<HTMLButtonElement, boolean> = (node) => ({
		async update(pending) {
			// The button is still disabled until the page is redrawn.
			await tick();
			if (!pending && document.activeElement === document.body) node.focus();
		}
	});
</script>

<svelte:window onkeydown={ignoreRepeatedEnter} />

{#if result.reviewed === 0 && !result.dropped}
	<p class="status">{emptyText}</p>
	{#if more}
		<button
			type="button"
			use:refocusAfter={more.pending}
			disabled={more.pending}
			onclick={more.onclick}
		>
			{more.label}
		</button>
	{/if}
	<p class="actions"><a href={resolve('/')}>Back to home</a></p>
{:else}
	<h2 id="session-heading" tabindex="-1" use:focusOnMount={!more}>Session complete</h2>
	<div class="summary" id="session-summary">
		<p data-testid="reviewed">{result.reviewed} reviewed</p>
		<p data-testid="grade-counts">
			Again {result.counts.again}, Hard {result.counts.hard}, Good {result.counts.good}, Easy {result
				.counts.easy}
		</p>
	</div>
	{#if more}
		<button
			type="button"
			aria-describedby="session-heading session-summary"
			use:focusOnMount
			use:refocusAfter={more.pending}
			disabled={more.pending}
			onclick={more.onclick}
		>
			{more.label}
		</button>
	{/if}
	<p class="actions"><a href={resolve('/')}>Back to home</a></p>
{/if}
