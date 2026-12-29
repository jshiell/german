<script lang="ts">
	import type { MarkResult } from '#lib/marking/mark.ts';
	import { ruleText } from '#lib/marking/rule-text.ts';
	import WrongTyped from '#lib/marking/WrongTyped.svelte';

	let {
		result,
		answer,
		typed,
		built = false,
		label
	}: {
		result: MarkResult;
		answer: string;
		/** The answer was typed, so a wrong one is shown against the expected one. */
		typed: boolean;
		/** The answer was built from tiles, so a wrong one is quoted whole. */
		built?: boolean;
		/** Names the box answered, where a card has more than one. */
		label?: string;
	} = $props();

	const LOOKS = { correct: 'right', 'accepted-with-note': 'close', wrong: 'wrong' } as const;
</script>

<p class={['feedback', result.nearMiss ? 'close' : LOOKS[result.outcome]]} data-testid="feedback">
	{#if label}{label}:
	{/if}
	{#if result.outcome === 'wrong' && typed}
		<WrongTyped {answer} expected={result.expected} nearly={result.nearMiss} />
	{:else if result.outcome === 'wrong' && built}
		Wrong. You built <span lang="de">{answer}</span>. Expected
		<span lang="de">{result.expected}</span>
	{:else if result.outcome === 'wrong'}
		Wrong. You chose <span lang="de">{answer}</span>. Expected
		<span lang="de">{result.expected}</span>
	{:else if result.outcome === 'accepted-with-note'}
		Correct, written with {result.rules.map(ruleText).join(', ')}. Expected
		<span lang="de">{result.expected}</span>
	{:else}
		Correct
	{/if}
</p>
