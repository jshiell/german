import { describe, expect, it } from 'vitest';
import { splitWords } from '#lib/glossary/words.ts';

const wordsOf = (text: string, options?: { gap?: boolean }) =>
	splitWords(text, options)
		.filter((segment) => segment.word)
		.map((segment) => segment.text);

const joined = (text: string, options?: { gap?: boolean }) =>
	splitWords(text, options)
		.map((segment) => segment.text)
		.join('');

describe('splitWords', () => {
	it('marks words, hyphenated ones included, and keeps everything else', () => {
		expect(wordsOf('Die E-Mail ist da.')).toEqual(['Die', 'E-Mail', 'ist', 'da']);
		expect(joined('Die E-Mail ist da.')).toBe('Die E-Mail ist da.');
	});

	it.each([
		['Ich ___ müde. (sein)', ['Ich', 'müde']],
		['___ Haus ist neu. (the)', ['Haus', 'ist', 'neu']]
	])('leaves the bracketed cue of a gap sentence plain: %s', (text, expected) => {
		expect(wordsOf(text, { gap: true })).toEqual(expected);
		expect(joined(text, { gap: true })).toBe(text);
	});

	it('keeps bracketed words outside a gap sentence', () => {
		expect(wordsOf('Er kommt (heute).')).toEqual(['Er', 'kommt', 'heute']);
	});
});
