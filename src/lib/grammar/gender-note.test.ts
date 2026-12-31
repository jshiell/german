import { describe, expect, it } from 'vitest';
import type { GrammarItem } from '#lib/content/schema.ts';
import { genderNote, genderNoteRuns } from '#lib/grammar/gender-note.ts';

const base: GrammarItem = {
	id: 'x-1',
	type: 'typed',
	sentence: 'Ich fahre mit ___ Bus.',
	translation: 'I take the bus.',
	accepted: ['dem'],
	reviewed: true
};

describe('genderNote', () => {
	it.each([
		['masculine', 'Bus', 'Bus is masculine (der Bus)'],
		['feminine', 'Bank', 'Bank is feminine (die Bank)'],
		['neuter', 'Kind', 'Kind is neuter (das Kind)'],
		['plural', 'Eltern', 'Eltern are plural (die Eltern)']
	] as const)('names a %s noun', (gender, word, text) => {
		expect(genderNote({ ...base, noun: { word, gender } })).toBe(text);
	});

	it('is null for an item without a noun', () => {
		expect(genderNote(base)).toBeNull();
	});
});

describe('genderNoteRuns', () => {
	it('marks the noun and its article as German', () => {
		const item = { ...base, noun: { word: 'Bus', gender: 'masculine' as const } };

		expect(genderNoteRuns(item)).toEqual([
			{ text: 'Bus', lang: 'de' },
			{ text: ' is masculine (' },
			{ text: 'der Bus', lang: 'de' },
			{ text: ')' }
		]);
	});
});
