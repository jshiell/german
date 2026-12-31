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

const englishOf = (text: string, options?: { gap?: boolean }) =>
	splitWords(text, options)
		.filter((segment) => segment.lang === 'en')
		.map((segment) => segment.text);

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

	it.each([
		['Er ___. (kommen, past)', ['past']],
		['___ Park. (in the)', ['in the']],
		['___ 2020. (since / for)', ['since / for']],
		['Ich warte ___. (da + preposition)', ['preposition']],
		['___ Frau. (a form of der, die or das)', ['a form of', 'or']],
		['___ kommt. (der Film)', []],
		['___ ist gut. (the film)', ['the film']]
	])('marks the English words of a gap hint: %s', (text, expected) => {
		expect(englishOf(text, { gap: true })).toEqual(expected);
		expect(joined(text, { gap: true })).toBe(text);
	});

	it('takes "in" next to "+" as German', () => {
		expect(englishOf('Er wohnt ___. (in + dem)', { gap: true })).toEqual([]);
		expect(englishOf('___ Park. (in the)', { gap: true })).toEqual(['in the']);
	});

	it('marks no English outside a gap sentence', () => {
		expect(englishOf('Er kommt (in the).')).toEqual([]);
	});
});
