import { describe, expect, it } from 'vitest';
import { mark, markChoice, markWritten } from '#lib/marking/mark.ts';

describe('markChoice', () => {
	it.each([
		['the only variant', 'der', ['der'], 'der'],
		['a later variant', 'das', ['der', 'das'], 'das']
	])('a chosen option that is accepted is correct: %s', (_label, chosen, accepted, expected) => {
		expect(markChoice(chosen, accepted)).toEqual({ outcome: 'correct', expected });
	});

	it('a chosen option that is not accepted is wrong and reports the first variant', () => {
		expect(markChoice('die', ['der', 'das'])).toEqual({ outcome: 'wrong', expected: 'der' });
	});

	it.each([
		['ss for ß', 'Masse', ['Maße']],
		['a different case', 'maße', ['Maße']]
	])('guard: a chosen option is wrong for %s', (_label, chosen, accepted) => {
		expect(markChoice(chosen, accepted)).toEqual({ outcome: 'wrong', expected: 'Maße' });
	});

	it('guard: an exact option with ß is correct', () => {
		expect(markChoice('Maße', ['Maße'])).toEqual({ outcome: 'correct', expected: 'Maße' });
	});

	it('does not trim or apply rules', () => {
		expect(markChoice(' Mädchen', ['Mädchen']).outcome).toBe('wrong');
		expect(markChoice('Maedchen', ['Mädchen']).outcome).toBe('wrong');
	});

	it('matches across Unicode normalisation forms', () => {
		const composed = 'Mädchen';
		expect(markChoice(composed.normalize('NFD'), [composed]).outcome).toBe('correct');
	});

	it('throws for an empty list of accepted answers', () => {
		expect(() => markChoice('der', [])).toThrow();
	});
});

describe('mark', () => {
	it.each([
		['a single variant', 'Essen', ['Essen'], 'Essen'],
		['the second variant', 'Speise', ['Essen', 'Speise'], 'Speise']
	])('an exact answer is correct: %s', (_label, answer, accepted, expected) => {
		expect(mark(answer, accepted)).toEqual({ outcome: 'correct', rules: [], expected });
	});

	it.each([['a different word', 'Trinken', ['Essen', 'Speise']]])(
		'anything else is wrong: %s',
		(_label, answer, accepted) => {
			expect(mark(answer, accepted)).toEqual({
				outcome: 'wrong',
				rules: [],
				expected: accepted[0]
			});
		}
	);

	it.each([
		['a lower-case first letter', 'essen', ['Essen'], 'Essen'],
		['a lower-case lemma', 'danke', ['Danke'], 'Danke'],
		['all capitals', 'ESSEN', ['Essen'], 'Essen'],
		['a multi-word variant', 'guten morgen', ['Guten Morgen'], 'Guten Morgen']
	])('accepts a case-only difference with a note: %s', (_label, answer, accepted, expected) => {
		expect(mark(answer, accepted)).toEqual({
			outcome: 'accepted-with-note',
			rules: ['case'],
			expected
		});
	});

	it.each([
		['in the answer', 'Guten \t Morgen', 'Guten Morgen'],
		['in the accepted answer', 'Guten Morgen', 'Guten  Morgen']
	])('counts a run of spaces as one: %s', (_label, answer, accepted) => {
		expect(mark(answer, [accepted])).toEqual({
			outcome: 'correct',
			rules: [],
			expected: 'Guten Morgen'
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

	it('guard: a mark alone is not an answer', () => {
		expect(markWritten('.', ['bin']).outcome).toBe('wrong');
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

	it.each([
		['Gruesse', ['Grüße'], ['ue-for-ü', 'ss-for-ß'] as const, 'Grüße'],
		['Grüsse', ['Grüße'], ['ss-for-ß'] as const, 'Grüße'],
		['fuer Brueder', ['für Brüder'], ['ue-for-ü'] as const, 'für Brüder'],
		['fuer Brüder', ['für Brüder'], ['ue-for-ü'] as const, 'für Brüder'],
		['Fussgaenger', ['Fußgänger'], ['ae-for-ä', 'ss-for-ß'] as const, 'Fußgänger']
	])('guard: combines rules per occurrence: %s', (answer, accepted, rules, expected) => {
		expect(mark(answer, accepted)).toEqual({
			outcome: 'accepted-with-note',
			rules,
			expected
		});
	});

	it.each([['a dropped umlaut', 'Madchen', ['Mädchen']]])(
		'guard: stays wrong for %s',
		(_label, answer, accepted) => {
			expect(mark(answer, accepted)).toEqual({
				outcome: 'wrong',
				rules: [],
				expected: accepted[0]
			});
		}
	);

	it.each([
		['aepfel', ['Äpfel'], ['ae-for-ä', 'case'] as const, 'Äpfel'],
		['GRUESSE', ['Grüße'], ['ue-for-ü', 'ss-for-ß', 'case'] as const, 'Grüße'],
		['STRASSE', ['Straße'], ['ss-for-ß', 'case'] as const, 'Straße'],
		['STRAẞE', ['Straße'], ['case'] as const, 'Straße']
	])('combines case with the written-out rules: %s', (answer, accepted, rules, expected) => {
		expect(mark(answer, accepted)).toEqual({ outcome: 'accepted-with-note', rules, expected });
	});

	it('guard: no case rule when only the written-out rules are used', () => {
		expect(mark('Gruesse', ['Grüße']).rules).toEqual(['ue-for-ü', 'ss-for-ß']);
	});

	it('guard: rules never apply to the learner answer', () => {
		expect(mark('Mädchen', ['Maedchen'])).toEqual({
			outcome: 'wrong',
			rules: [],
			expected: 'Maedchen'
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
