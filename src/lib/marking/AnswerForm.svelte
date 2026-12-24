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

	function submit(event: SubmitEvent) {
		event.preventDefault();
		onsubmit();
	}
</script>

<form onsubmit={submit}>
	<label>
		Answer
		<input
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
</form>
