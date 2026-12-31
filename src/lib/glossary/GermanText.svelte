<script module lang="ts">
	import content from 'virtual:content';
	import { createDictionary } from '#lib/glossary/dictionary.ts';

	const dictionary = createDictionary(content);
</script>

<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { definitionRuns } from '#lib/glossary/dictionary.ts';
	import Runs from '#lib/glossary/Runs.svelte';
	import { joinRuns } from '#lib/glossary/runs.ts';
	import { splitWords } from '#lib/glossary/words.ts';

	let {
		text,
		label = '',
		gap = false,
		answered = true,
		clickable = true,
		...attributes
	}: HTMLAttributes<HTMLParagraphElement> & {
		/** German text; each word with a definition can be clicked. */
		text: string;
		/** Plain text before it. */
		label?: string;
		/** A gap sentence, whose bracketed cue is not clickable. */
		gap?: boolean;
		/** Whether the answer is out, so a definition may give article and base form. */
		answered?: boolean;
		/** False while a lookup could give the answer away. */
		clickable?: boolean;
	} = $props();

	const segments = $derived(
		splitWords(text, { gap }).map((segment) => ({
			...segment,
			found: clickable && segment.word ? dictionary.lookup(segment.text) : []
		}))
	);
	// Closes whenever the text changes or stops being clickable, so a definition never carries
	// over to another question, even to the same card coming straight back.
	let open = $derived.by<number | null>(() => {
		void text;
		void clickable;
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
			</button>{:else if segment.lang}<span lang={segment.lang}>
				{segment.text}
			</span>{:else}{segment.text}{/if}{/each}
</p>
<p class="definition" data-testid="definition" aria-live="polite">
	{#if shown}{#each definitionRuns(shown.text, shown.found, answered) as line (joinRuns(line))}<span>
				<Runs runs={line} />
			</span>{/each}{/if}
</p>
