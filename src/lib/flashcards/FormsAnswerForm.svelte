<script lang="ts">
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
			/>
		</label>
	{/each}
	<button type="submit">Check</button>
	<LetterButtons target={() => inputs[lastUsed]!} />
</form>
