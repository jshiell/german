<script lang="ts">
	import { focusOnMount } from '#lib/focus.ts';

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

	const LETTERS = ['ä', 'ö', 'ü', 'ß'];

	let input: HTMLInputElement;

	/** Puts a letter at the cursor, or in place of the selection. */
	function insert(letter: string) {
		input.setRangeText(letter, input.selectionStart!, input.selectionEnd!, 'end');
		value = input.value;
		input.focus();
	}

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
			aria-describedby={describedby}
			use:focusOnMount
		/>
	</label>
	<button type="submit">Check</button>
	<div role="group" aria-label="German letters">
		{#each LETTERS as letter (letter)}
			<!-- Cancelling mousedown keeps the focus, and a phone's keyboard, on the box. -->
			<button
				type="button"
				class="secondary"
				onmousedown={(event) => event.preventDefault()}
				onclick={() => insert(letter)}
			>
				{letter}
			</button>
		{/each}
	</div>
</form>
