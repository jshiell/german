import { describe, expect, it } from 'vitest';
import { explanationParagraphs, markedRuns, stripMarks } from '#lib/grammar/explanation.ts';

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

describe('markedRuns', () => {
	it('marks what is between stars as German, without the stars', () => {
		expect(markedRuns('a *b c.* d *e*')).toEqual([
			{ text: 'a ' },
			{ text: 'b c.', lang: 'de' },
			{ text: ' d ' },
			{ text: 'e', lang: 'de' }
		]);
	});

	it.each(['a * b', 'a ** b', 'a * b* c'])(
		'leaves a star without a partner as text: %s',
		(text) => {
			expect(markedRuns(text)).toEqual([{ text }]);
		}
	);

	it('is stripped to the plain text', () => {
		expect(stripMarks('takes *den*.\n\n*Ja*')).toBe('takes den.\n\nJa');
	});
});
