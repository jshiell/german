import { onMount } from 'svelte';
import { pickGermanVoice } from '#lib/speech/voice.ts';

export interface GermanSpeech {
	/** Whether there is a German voice to speak with. */
	readonly available: boolean;
	speak: (text: string) => void;
}

/** Speech in German for one component; call it while the component is being set up. */
export function germanSpeech(): GermanSpeech {
	let voice = $state.raw<SpeechSynthesisVoice>();

	onMount(() => {
		const synth = window.speechSynthesis;
		if (!synth) return;
		const read = () => (voice = pickGermanVoice(synth.getVoices()));
		read();
		// Older browsers have the list but cannot say that it changed.
		synth.addEventListener?.('voiceschanged', read);
		return () => synth.removeEventListener?.('voiceschanged', read);
	});

	return {
		get available() {
			return voice !== undefined;
		},
		speak(text) {
			if (!voice) return;
			const utterance = new SpeechSynthesisUtterance(text);
			utterance.voice = voice;
			// Without it the page's `en` applies to the utterance.
			utterance.lang = voice.lang.replace('_', '-');
			window.speechSynthesis.speak(utterance);
		}
	};
}
