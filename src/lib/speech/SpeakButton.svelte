<script lang="ts">
	import type { GermanSpeech } from '#lib/speech/german-voice.svelte.ts';

	let { speech, text, label }: { speech: GermanSpeech; text: string; label: string } = $props();
</script>

{#if speech.available}
	<button type="button" class="secondary" onclick={() => speech.speak(text)}>{label}</button>
{/if}
