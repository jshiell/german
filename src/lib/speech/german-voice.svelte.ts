import { onMount } from 'svelte';
import { pickGermanVoice } from '#lib/speech/voice.ts';

export interface GermanSpeech {
	/** Whether there is a German voice to speak with. */
	readonly available: boolean;
	/** Says the text, in place of anything still being said. */
	speak: (text: string) => void;
	stop: () => void;
}

/** Speech in German for one component; call it while the component is being set up. */
export function germanSpeech(): GermanSpeech {
	let voice = $state.raw<SpeechSynthesisVoice>();

	/** Only what is speaking or queued is cancelled; idle speech is left alone. */
	function stop() {
		const synth = window.speechSynthesis;
		if (synth?.speaking || synth?.pending) synth.cancel();
	}

	onMount(() => {
		const synth = window.speechSynthesis;
		if (!synth) return;
		const read = () => (voice = pickGermanVoice(synth.getVoices()));
		read();
		// Older browsers have the list but cannot say that it changed.
		synth.addEventListener?.('voiceschanged', read);
		return () => {
			synth.removeEventListener?.('voiceschanged', read);
			stop();
		};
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
			stop();
			window.speechSynthesis.speak(utterance);
		},
		stop
	};
}
