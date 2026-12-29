import { describe, expect, it } from 'vitest';
import { isNearMiss } from '#lib/marking/near-miss.ts';

const tisch = ['der Tisch', 'Tisch'];

describe('isNearMiss', () => {
	it.each([
		['one letter replaced', 'der Tosch'],
		['one letter missing', 'der Tich'],
		['one letter extra', 'der Tiscch'],
		['two neighbouring letters swapped', 'der Tsich'],
		['the bare lemma with a slip', 'Tisc']
	])('is near with %s', (_, answer) => {
		expect(isNearMiss(answer, tisch)).toBe(true);
	});

	it('ignores capitals and the punctuation that ends the answer', () => {
		expect(isNearMiss('DER TOSCH.', tisch)).toBe(true);
		expect(isNearMiss('  der   tosch ', tisch)).toBe(true);
	});

	it.each([
		['two slips', 'der Tosc'],
		['a word too many', 'der Tosch x'],
		['a slip in each of two words', 'derr Tosch']
	])('is not near with %s', (_, answer) => {
		expect(isNearMiss(answer, tisch)).toBe(false);
	});

	it.each([
		['a wrong article', 'die Tisch', tisch],
		['a slip in a word of three letters', 'Zg', ['der Zug', 'Zug']],
		['an empty answer', '', tisch]
	])('is not near with %s', (_, answer, forms) => {
		expect(isNearMiss(answer, forms)).toBe(false);
	});

	it('is not near with a slip in each of two longer words', () => {
		expect(isNearMiss('gutem Morgan', ['guten Morgen'])).toBe(false);
	});

	it('is near with a slip in the longer word of a phrase', () => {
		expect(isNearMiss('zu Hasue', ['zu Hause'])).toBe(true);
	});

	it.each([
		['the umlaut written out and a letter missing', 'Kaes', 'Käse'],
		['ß typed for ss', 'daß', 'dass'],
		['ss written for ß and a letter wrong', 'Gruesee', 'Grüße'],
		['the umlaut kept and ß missing', 'Grüe', 'Grüße'],
		['ae written in one word and a slip in another', 'schoene Reisse', 'schöne Reise']
	])('is near with %s', (_, answer, form) => {
		expect(isNearMiss(answer, [form])).toBe(true);
	});

	it('counts the letters of the expected word as it is spelt', () => {
		expect(isNearMiss('Tuet', ['Tür'])).toBe(false);
	});
});
