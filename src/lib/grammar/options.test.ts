import { describe, expect, it } from 'vitest';
import type { GrammarItem } from '#lib/content/schema.ts';
import { choiceOptions } from '#lib/grammar/options.ts';

type ChoiceItem = Extract<GrammarItem, { type: 'choice' }>;

const item: ChoiceItem = {
	// An id that adds nothing to four options, so the shift alone sets the order below.
	id: 'd',
	type: 'choice',
	sentence: 'Du ___ mein Freund.',
	translation: 'You are my friend.',
	accepted: ['bist', 'bisst'],
	distractors: ['bin', 'ist', 'seid'],
	reviewed: true
};

describe('choiceOptions', () => {
	it('offers the first accepted answer once, and every distractor once', () => {
		expect([...choiceOptions(item, 0)].sort()).toEqual(['bin', 'bist', 'ist', 'seid']);
	});

	it.each([
		[0, ['bist', 'bin', 'ist', 'seid']],
		[1, ['bin', 'ist', 'seid', 'bist']],
		[2, ['ist', 'seid', 'bist', 'bin']],
		[3, ['seid', 'bist', 'bin', 'ist']],
		[4, ['bist', 'bin', 'ist', 'seid']]
	])('rotates left by reps: reps %i', (reps, expected) => {
		expect(choiceOptions(item, reps)).toEqual(expected);
	});
});

describe('choiceOptions, where each item starts', () => {
	// `ab` and `ba` tell the hash of the id from a sum of its characters, which puts both at 1.
	it.each([
		['a', 3],
		['b', 2],
		['c', 1],
		['d', 0],
		['ab', 3],
		['ba', 1]
	])('puts the right answer of item %s at position %i on its first showing', (id, position) => {
		expect(choiceOptions({ ...item, id }, 0).indexOf('bist')).toBe(position);
	});
});
