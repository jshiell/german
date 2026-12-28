import { describe, expect, it } from 'vitest';
import type { GrammarItem } from '#lib/content/schema.ts';
import { fillGap, gapGrade, markGap, spokenText } from '#lib/grammar/gap.ts';

const typed: GrammarItem = {
	id: 'ich',
	type: 'typed',
	sentence: 'Ich ___ müde.',
	translation: 'I am tired.',
	accepted: ['bin'],
	reviewed: true
};

const umlaut: GrammarItem = {
	id: 'tuer',
	type: 'typed',
	sentence: 'Mach die ___ zu.',
	translation: 'Close the door.',
	accepted: ['Tür'],
	reviewed: true
};

const choice: GrammarItem = {
	id: 'du',
	type: 'choice',
	sentence: 'Du ___ mein Freund.',
	translation: 'You are my friend.',
	accepted: ['bist'],
	distractors: ['bin', 'ist'],
	reviewed: true
};

describe('markGap', () => {
	it.each([
		['typed right', typed, 'bin', 'correct', 'bin'],
		['typed case-only difference', typed, 'Bin', 'accepted-with-note', 'bin'],
		['typed with spaces trimmed', typed, ' bin ', 'correct', 'bin'],
		['typed with a final mark', typed, 'bin.', 'correct', 'bin'],
		['typed ue for ü', umlaut, 'Tuer', 'accepted-with-note', 'Tür'],
		['choice right', choice, 'bist', 'correct', 'bist'],
		['choice distractor', choice, 'bin', 'wrong', 'bist']
	] as const)('%s', (_label, item, answer, outcome, expected) => {
		expect(markGap(item, answer)).toMatchObject({ outcome, expected });
	});

	it('names the rule used for an accepted-with-note answer', () => {
		expect(markGap(umlaut, 'Tuer').rules).toEqual(['ue-for-ü']);
	});

	it('gives a choice result no rules', () => {
		expect(markGap(choice, 'bist').rules).toEqual([]);
	});
});

describe('gapGrade', () => {
	it.each([
		['correct', 'good'],
		['accepted-with-note', 'good'],
		['wrong', 'again']
	] as const)('%s is %s', (outcome, grade) => {
		expect(gapGrade({ outcome, rules: [], expected: 'x' })).toBe(grade);
	});
});

describe('fillGap', () => {
	it('puts the expected answer in the gap', () => {
		expect(fillGap(typed, 'bin')).toBe('Ich bin müde.');
	});
});

describe('spokenText', () => {
	it('is the completed sentence without its cue', () => {
		const cued: GrammarItem = { ...typed, sentence: 'Ich ___ müde. (sein)' };

		expect(spokenText(cued, 'bin')).toBe('Ich bin müde.');
	});

	it('is the whole answer to an order item', () => {
		const order: GrammarItem = {
			id: 'order',
			type: 'order',
			translation: 'I am tired.',
			tiles: ['müde', 'ich', 'bin'],
			accepted: ['Ich bin müde.'],
			reviewed: true
		};

		expect(spokenText(order, 'Ich bin müde.')).toBe('Ich bin müde.');
	});
});

describe('markGap on an order item', () => {
	const order: GrammarItem = {
		id: 'order',
		type: 'order',
		translation: 'Today I am tired.',
		tiles: ['müde', 'ich', 'heute', 'bin'],
		accepted: ['Heute bin ich müde.', 'Ich bin heute müde.'],
		reviewed: true
	};

	it('ignores case and punctuation, and expects the order that matched', () => {
		expect(markGap(order, 'Ich bin heute müde')).toEqual({
			outcome: 'correct',
			rules: [],
			expected: 'Ich bin heute müde.'
		});
	});

	it('guard: an exact accepted order is correct', () => {
		expect(markGap(order, 'Heute bin ich müde.').outcome).toBe('correct');
	});

	it('guard: another order is wrong, expecting the first', () => {
		expect(markGap(order, 'Heute ich bin müde')).toMatchObject({
			outcome: 'wrong',
			expected: 'Heute bin ich müde.'
		});
	});
});
