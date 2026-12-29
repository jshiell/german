<script lang="ts">
	import { focusOnMount } from '#lib/focus.ts';
	import LetterButtons from '#lib/marking/LetterButtons.svelte';

	let {
		value = $bindable(),
		describedby,
		onsubmit
	}: {
		value: string;
		/** Id of the text being answered. */
		describedby: string;
		onsubmit: () => void;
	} = $props();

	let input: HTMLInputElement;

	function submit(event: SubmitEvent) {
		event.preventDefault();
		onsubmit();
	}
</script>

<form onsubmit={submit}>
	<label>
		Answer
		<input
			bind:this={input}
			bind:value
			autocomplete="off"
			autocapitalize="off"
			autocorrect="off"
			spellcheck="false"
			lang="de"
			aria-describedby={describedby}
			use:focusOnMount
		/>
	</label>
	<button type="submit">Check</button>
	<LetterButtons target={() => input} />
</form>
