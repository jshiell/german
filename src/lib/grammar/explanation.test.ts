import { describe, expect, it } from 'vitest';
import { explanationParagraphs } from '#lib/grammar/explanation.ts';

describe('explanationParagraphs', () => {
	it('keeps text without a blank line as one paragraph', () => {
		expect(explanationParagraphs('haben: ich habe, du hast.')).toEqual([
			'haben: ich habe, du hast.'
		]);
	});

	it('starts a new paragraph at a blank line', () => {
		expect(explanationParagraphs('First.\n\nSecond.')).toEqual(['First.', 'Second.']);
	});

	it('drops surrounding whitespace and extra blank lines', () => {
		expect(explanationParagraphs('\n\n First. \n\n\n\n Second.\n\n')).toEqual([
			'First.',
			'Second.'
		]);
	});

	it('keeps a single line break inside one paragraph', () => {
		expect(explanationParagraphs('One\ntwo')).toEqual(['One\ntwo']);
	});
});
