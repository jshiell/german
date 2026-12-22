<script module lang="ts">
	import content from 'virtual:content';
	import { createDictionary } from '#lib/glossary/dictionary.ts';

	const dictionary = createDictionary(content);
</script>

<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { definitionLines } from '#lib/glossary/dictionary.ts';
	import { splitWords } from '#lib/glossary/words.ts';

	let {
		text,
		label = '',
		gap = false,
		answered = true,
		...attributes
	}: HTMLAttributes<HTMLParagraphElement> & {
		/** German text; each word with a definition can be clicked. */
		text: string;
		/** Plain text before it. */
		label?: string;
		/** A gap sentence, whose bracketed cue is left plain. */
		gap?: boolean;
		/** Whether the answer is out, so a definition may give article and base form. */
		answered?: boolean;
	} = $props();

	const segments = $derived(
		splitWords(text, { gap }).map((segment) => ({
			...segment,
			found: segment.word ? dictionary.lookup(segment.text) : []
		}))
	);
	// Closes whenever the text changes, so a definition never carries over to another question.
	let open = $derived.by<number | null>(() => {
		void text;
		return null;
	});
	const shown = $derived(open === null ? undefined : segments[open]);
</script>

<p {...attributes}>
	{label}{#each segments as segment, index (index)}{#if segment.found.length > 0}<button
				type="button"
				class="word"
				aria-expanded={open === index}
				onclick={() => (open = open === index ? null : index)}
			>
				{segment.text}
			</button>{:else}{segment.text}{/if}{/each}
</p>
<p class="definition" data-testid="definition" aria-live="polite">
	{#if shown}{#each definitionLines(shown.text, shown.found, answered) as line (line)}<span>
				{line}
			</span>{/each}{/if}
</p>
