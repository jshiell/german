<script lang="ts">
	import type { MarkResult } from '#lib/marking/mark.ts';
	import { ruleText } from '#lib/marking/rule-text.ts';
	import WrongTyped from '#lib/marking/WrongTyped.svelte';

	/** `typed` says the answer was typed: only then does a wrong answer show what was written. */
	let { result, answer, typed }: { result: MarkResult; answer: string; typed: boolean } = $props();
</script>

<p class="feedback" data-testid="feedback">
	{#if result.outcome === 'wrong' && typed}
		<WrongTyped {answer} expected={result.expected} />
	{:else if result.outcome === 'wrong'}
		Wrong. Expected {result.expected}
	{:else if result.outcome === 'accepted-with-note'}
		Correct, written with {result.rules.map(ruleText).join(', ')}. Expected {result.expected}
	{:else}
		Correct
	{/if}
</p>
