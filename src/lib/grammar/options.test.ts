import { describe, expect, it } from 'vitest';
import type { GrammarItem } from '#lib/content/schema.ts';
import { choiceOptions } from '#lib/grammar/options.ts';

type ChoiceItem = Extract<GrammarItem, { type: 'choice' }>;

const item: ChoiceItem = {
	id: 'du',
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
