<script lang="ts">
	import type { GermanSpeech } from '#lib/speech/german-voice.svelte.ts';

	let { speech, text, label }: { speech: GermanSpeech; text: string; label: string } = $props();
</script>

{#if speech.available}
	<button
		type="button"
		class="secondary"
		onmousedown={(event) => event.preventDefault()}
		onclick={() => speech.speak(text)}
	>
		{label}
	</button>
{/if}
