<script lang="ts">
	let {
		target
	}: {
		/** The box a letter goes into. */
		target: () => HTMLInputElement;
	} = $props();

	const LETTERS = ['ä', 'ö', 'ü', 'ß'];

	/** Puts a letter at the cursor, or in place of the selection. */
	function insert(letter: string) {
		const input = target();
		input.setRangeText(letter, input.selectionStart!, input.selectionEnd!, 'end');
		input.dispatchEvent(new Event('input', { bubbles: true }));
		input.focus();
	}
</script>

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
