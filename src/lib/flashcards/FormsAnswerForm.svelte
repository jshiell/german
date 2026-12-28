<script lang="ts">
	import { focusOnMount } from '#lib/focus.ts';
	import LetterButtons from '#lib/marking/LetterButtons.svelte';

	let {
		values = $bindable(),
		describedby,
		onsubmit
	}: {
		/** The present, past and perfect as typed. */
		values: string[];
		/** Ids of the text being answered. */
		describedby: string;
		onsubmit: () => void;
	} = $props();

	const BOXES = ['Present (er/sie/es)', 'Past', 'Perfect'];

	const inputs: HTMLInputElement[] = $state([]);
	/** The box a letter button writes into. */
	let lastUsed = 0;

	/** Enter in a box before the last moves on; only the last one submits the form. */
	function onkeydown(event: KeyboardEvent, i: number) {
		if (event.key !== 'Enter' || event.repeat || i === BOXES.length - 1) return;
		event.preventDefault();
		inputs[i + 1]!.focus();
	}

	function submit(event: SubmitEvent) {
		event.preventDefault();
		onsubmit();
	}
</script>

<form onsubmit={submit}>
	{#each BOXES as box, i (box)}
		<label>
			{box}
			<input
				bind:this={inputs[i]}
				bind:value={values[i]}
				autocomplete="off"
				autocapitalize="off"
				autocorrect="off"
				spellcheck="false"
				lang="de"
				aria-describedby={describedby}
				onfocus={() => (lastUsed = i)}
				onkeydown={(event) => onkeydown(event, i)}
				use:focusOnMount={i === 0}
			/>
		</label>
	{/each}
	<button type="submit">Check</button>
	<LetterButtons target={() => inputs[lastUsed]!} />
</form>
