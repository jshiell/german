import { describe, expect, it } from 'vitest';
import { mark } from '#lib/marking/mark.ts';

describe('mark', () => {
	it.each([
		['a single variant', 'Essen', ['Essen'], 'Essen'],
		['the second variant', 'Speise', ['Essen', 'Speise'], 'Speise']
	])('an exact answer is correct: %s', (_label, answer, accepted, expected) => {
		expect(mark(answer, accepted)).toEqual({ outcome: 'correct', rules: [], expected });
	});

	it.each([
		['a different case', 'essen', ['Essen']],
		['a different word', 'Trinken', ['Essen', 'Speise']]
	])('anything else is wrong: %s', (_label, answer, accepted) => {
		expect(mark(answer, accepted)).toEqual({
			outcome: 'wrong',
			rules: [],
			expected: accepted[0]
		});
	});

	const composed = 'Mädchen';
	const decomposed = composed.normalize('NFD');

	it.each([
		['surrounding whitespace', ' Essen\n', ['Essen'], 'Essen'],
		['a decomposed answer', decomposed, [composed], composed],
		['a decomposed variant', composed, [decomposed], composed]
	])('trims and normalises: %s', (_label, answer, accepted, expected) => {
		expect(mark(answer, accepted)).toEqual({ outcome: 'correct', rules: [], expected });
	});

	it('reports the normalised first variant when wrong', () => {
		expect(mark('Essen', [decomposed]).expected).toBe(composed);
	});

	it('accepts ae for ä with a note', () => {
		expect(mark('Maedchen', ['Mädchen'])).toEqual({
			outcome: 'accepted-with-note',
			rules: ['ae-for-ä'],
			expected: 'Mädchen'
		});
	});

	it('accepts oe for ö with a note', () => {
		expect(mark('schoen', ['schön'])).toEqual({
			outcome: 'accepted-with-note',
			rules: ['oe-for-ö'],
			expected: 'schön'
		});
	});

	it('accepts ue for ü with a note', () => {
		expect(mark('fuer', ['für'])).toEqual({
			outcome: 'accepted-with-note',
			rules: ['ue-for-ü'],
			expected: 'für'
		});
	});

	it('accepts ss for ß with a note', () => {
		expect(mark('Strasse', ['Straße'])).toEqual({
			outcome: 'accepted-with-note',
			rules: ['ss-for-ß'],
			expected: 'Straße'
		});
	});

	it.each([
		['Ä', 'Aepfel', 'Äpfel', 'ae-for-ä'],
		['Ö', 'Oel', 'Öl', 'oe-for-ö'],
		['Ü', 'Uebung', 'Übung', 'ue-for-ü']
	])('accepts a capital umlaut written out: %s', (_capital, answer, variant, rule) => {
		expect(mark(answer, [variant])).toEqual({
			outcome: 'accepted-with-note',
			rules: [rule],
			expected: variant
		});
	});

	it('prefers an exact variant over a rule', () => {
		expect(mark('Maedchen', ['Mädchen', 'Maedchen'])).toEqual({
			outcome: 'correct',
			rules: [],
			expected: 'Maedchen'
		});
	});

	it('throws for an empty list of accepted answers', () => {
		expect(() => mark('Essen', [])).toThrow();
	});
});
