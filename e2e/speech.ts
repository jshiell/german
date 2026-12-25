import type { Page } from '@playwright/test';

export interface FakeVoice {
	name: string;
	lang: string;
	localService: boolean;
}

export interface Utterance {
	text: string;
	voice: string | undefined;
	lang: string;
}

export const ENGLISH: FakeVoice = { name: 'Daniel', lang: 'en-GB', localService: true };
/** Written as some platforms report it, so a spec sees the language being put right. */
export const GERMAN: FakeVoice = { name: 'Anna', lang: 'de_DE', localService: true };

interface SpeechState {
	voices: FakeVoice[];
	spoken: Utterance[];
	cancels: number;
	speaking: boolean;
	pending: boolean;
	listeners: Set<() => void>;
}

type FakeWindow = Window & { fakeSpeech: SpeechState };

/**
 * Replaces the browser's speech synthesis, which has no German voice in the test browser. Call it
 * before `goto`: a full page load starts the record over.
 */
export async function stubSpeech(
	page: Page,
	{ voices = [ENGLISH, GERMAN], listeners = true } = {}
) {
	await page.addInitScript(
		({ voices, listeners }) => {
			const state: SpeechState = {
				voices,
				spoken: [],
				cancels: 0,
				speaking: false,
				pending: false,
				listeners: new Set()
			};
			(window as unknown as FakeWindow).fakeSpeech = state;

			class FakeUtterance {
				voice: FakeVoice | null = null;
				lang = '';
				text: string;
				constructor(text: string) {
					this.text = text;
				}
			}

			const synth = {
				get speaking() {
					return state.speaking;
				},
				get pending() {
					return state.pending;
				},
				getVoices: () => state.voices,
				speak({ text, voice, lang }: FakeUtterance) {
					state.spoken.push({ text, voice: voice?.name, lang });
					state.speaking = true;
				},
				cancel() {
					state.cancels++;
					state.speaking = false;
					state.pending = false;
				},
				...(listeners && {
					addEventListener: (_: string, listener: () => void) => state.listeners.add(listener),
					removeEventListener: (_: string, listener: () => void) => state.listeners.delete(listener)
				})
			};
			Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: synth });
			Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: FakeUtterance });
		},
		{ voices, listeners }
	);
}

export function spoken(page: Page): Promise<Utterance[]> {
	return page.evaluate(() => (window as unknown as FakeWindow).fakeSpeech.spoken);
}

/** Changes the voice list of a loaded page and says so, as a browser does. */
export function setVoices(page: Page, voices: FakeVoice[]) {
	return page.evaluate((next) => {
		const state = (window as unknown as FakeWindow).fakeSpeech;
		state.voices = next;
		for (const listener of state.listeners) listener();
	}, voices);
}

export function cancels(page: Page): Promise<number> {
	return page.evaluate(() => (window as unknown as FakeWindow).fakeSpeech.cancels);
}

/** What the browser says it is doing: speaking, holding a queued utterance, or neither. */
export function setBusy(page: Page, { speaking = false, pending = false }) {
	return page.evaluate(
		(busy) => Object.assign((window as unknown as FakeWindow).fakeSpeech, busy),
		{ speaking, pending }
	);
}
