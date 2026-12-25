import { describe, expect, it } from 'vitest';
import { pickGermanVoice } from '#lib/speech/voice.ts';

const voice = (name: string, lang: string, localService = true) => ({
	name,
	lang,
	localService
});

describe('pickGermanVoice', () => {
	it('gives none without a German voice', () => {
		expect(pickGermanVoice([voice('en', 'en-GB'), voice('dsb', 'dsb-DE')])).toBeUndefined();
		expect(pickGermanVoice([])).toBeUndefined();
	});

	it('prefers an on-device voice to an online one', () => {
		const voices = [voice('online', 'de-DE', false), voice('local', 'de-AT')];
		expect(pickGermanVoice(voices)?.name).toBe('local');
	});

	it('prefers de-DE to another variant, then keeps the list order', () => {
		expect(pickGermanVoice([voice('at', 'de-AT'), voice('de', 'de-DE')])?.name).toBe('de');
		expect(pickGermanVoice([voice('at', 'de-AT'), voice('ch', 'de-CH')])?.name).toBe('at');
	});

	it('counts an underscore variant and a bare de', () => {
		expect(pickGermanVoice([voice('at', 'de-AT'), voice('de', 'de_DE')])?.name).toBe('de');
		expect(pickGermanVoice([voice('bare', 'de')])?.name).toBe('bare');
	});

	it('uses an online voice when it is the only German one', () => {
		expect(pickGermanVoice([voice('en', 'en-US'), voice('online', 'de-DE', false)])?.name).toBe(
			'online'
		);
	});
});
