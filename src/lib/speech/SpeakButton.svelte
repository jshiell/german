<script lang="ts">
	import type { GermanSpeech } from '#lib/speech/german-voice.svelte.ts';

	let {
		speech,
		text,
		label,
		describedby
	}: {
		speech: GermanSpeech;
		text: string;
		label: string;
		/** Id of what the button belongs to, where a page has several alike. */
		describedby?: string;
	} = $props();
</script>

{#if speech.available}
	<button
		type="button"
		class="secondary"
		aria-describedby={describedby}
		onmousedown={(event) => event.preventDefault()}
		onclick={() => speech.speak(text)}
	>
		{label}
	</button>
{/if}
