type Voice = Pick<SpeechSynthesisVoice, 'lang' | 'localService'>;

const GERMAN = /^de([-_]|$)/i;
const FROM_GERMANY = /^de[-_]DE$/i;

/** On-device before online, then `de-DE` before other variants, then list order. */
export function pickGermanVoice<V extends Voice>(voices: V[]): V | undefined {
	const rank = (voice: V) => (voice.localService ? 0 : 2) + (FROM_GERMANY.test(voice.lang) ? 0 : 1);
	return voices.filter((voice) => GERMAN.test(voice.lang)).sort((a, b) => rank(a) - rank(b))[0];
}
