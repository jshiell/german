<script lang="ts">
	import { diffAnswer, type Segment } from '#lib/marking/diff.ts';

	let {
		answer,
		expected,
		nearly = false
	}: { answer: string; expected: string; nearly?: boolean | undefined } = $props();

	const diff = $derived(diffAnswer(answer, expected));
</script>

<!-- Whitespace inside the spans would show up in the text, so prettier must leave the markup alone. -->
<!-- prettier-ignore -->
{#snippet marked(segments: Segment[])}{#each segments as segment, index (index)}<span class:miss={segment.wrong}>{segment.text}</span>{/each}{/snippet}

<!-- prettier-ignore -->
<span>{nearly ? 'Wrong, but nearly.' : 'Wrong.'} You wrote <span data-testid="typed" class="typed" lang={diff.answer.length === 0 ? undefined : 'de'}>{#if diff.answer.length === 0}nothing{:else}{@render marked(diff.answer)}{/if}</span>. Expected <span data-testid="expected" lang="de">{@render marked(diff.expected)}</span></span>
