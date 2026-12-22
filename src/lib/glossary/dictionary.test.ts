import { describe, expect, it } from 'vitest';
import type { Content, Word } from '#lib/content/schema.ts';
import { createDictionary, definitionLines } from '#lib/glossary/dictionary.ts';

function word(lemma: string, extra: Partial<Word> = {}): Word {
	return {
		id: lemma,
		lemma,
		pos: 'other',
		gloss: `gloss of ${lemma}`,
		example: { de: 'x', en: 'x' },
		reviewed: true,
		...extra
	};
}

const noun = (lemma: string, article: 'der' | 'die' | 'das', plural?: string) =>
	word(lemma, { pos: 'noun', article, ...(plural ? { plural } : {}) });

function dictionaryOf(...words: Word[]) {
	const content: Content = {
		decks: [{ level: 'A1', topic: 't', words }],
		grammar: [],
		released: []
	};
	return createDictionary(content);
}

const bases = (entries: { base?: string }[]) => entries.map((entry) => entry.base);

describe('word-list lookup', () => {
	it('gives a noun with its article and gloss, and marks a plural', () => {
		const dictionary = dictionaryOf(noun('Apfel', 'der', 'Äpfel'));

		expect(dictionary.lookup('Apfel')).toEqual([
			{ base: 'Apfel', article: 'der', meaning: 'gloss of Apfel' }
		]);
		expect(dictionary.lookup('Äpfel')).toEqual([
			{ base: 'Apfel', article: 'der', meaning: 'gloss of Apfel', plural: true }
		]);
	});

	it('lets a capitalised word match either case, as at the start of a sentence', () => {
		const dictionary = dictionaryOf(word('essen'), noun('Essen', 'das'));

		expect(bases(dictionary.lookup('Essen'))).toEqual(['essen', 'Essen']);
	});

	it('never matches a lower-case word to a capitalised lemma', () => {
		const dictionary = dictionaryOf(word('essen'), noun('Essen', 'das'), noun('Würde', 'die'));

		expect(bases(dictionary.lookup('essen'))).toEqual(['essen']);
		expect(dictionary.lookup('würde')).toEqual([]);
	});

	it('matches a reflexive verb without sich', () => {
		expect(bases(dictionaryOf(word('sich freuen')).lookup('freuen'))).toEqual(['sich freuen']);
	});

	it('lists a word whose plural is its lemma once', () => {
		const dictionary = dictionaryOf(noun('Brötchen', 'das', 'Brötchen'));

		expect(dictionary.lookup('Brötchen')).toEqual([
			{ base: 'Brötchen', article: 'das', meaning: 'gloss of Brötchen' }
		]);
	});

	it('gives nothing for a multi-word lemma or an unknown word', () => {
		const dictionary = dictionaryOf(word('zu Hause'));

		expect(dictionary.lookup('Hause')).toEqual([]);
		expect(dictionary.lookup('Tisch')).toEqual([]);
	});
});

describe('definition lines', () => {
	const apple = { base: 'Apfel', article: 'der', meaning: 'apple' };

	it('give article, base form and plural once the answer is out', () => {
		expect(
			definitionLines('Brot', [{ base: 'Brot', article: 'das', meaning: 'bread' }], true)
		).toEqual(['das Brot: bread']);
		expect(definitionLines('Äpfel', [{ ...apple, plural: true }], true)).toEqual([
			'der Apfel (plural): apple'
		]);
		expect(definitionLines('bin', [{ base: 'sein, ich form', meaning: 'am' }], true)).toEqual([
			'bin (sein, ich form): am'
		]);
		expect(definitionLines('Esse', [{ meaning: 'chimney' }], true)).toEqual(['Esse: chimney']);
		expect(definitionLines('Rot', [{ base: 'rot', meaning: 'red' }], true)).toEqual(['rot: red']);
	});

	it('give only the word and its meaning before the answer', () => {
		expect(definitionLines('Äpfel', [{ ...apple, plural: true }], false)).toEqual(['Äpfel: apple']);
	});

	it.each([
		['through (+ accusative)', 'through'],
		['interest (in, an + dat.)', 'interest'],
		['on (vertical) (+ acc. or dat.)', 'on (vertical)']
	])('leave a note naming a case out until the answer is out: %s', (meaning, before) => {
		expect(definitionLines('x', [{ meaning }], false)).toEqual([`x: ${before}`]);
		expect(definitionLines('x', [{ meaning }], true)).toEqual([`x: ${meaning}`]);
	});

	it('do not repeat a line', () => {
		expect(definitionLines('Apfel', [apple, { ...apple, article: 'die' }], false)).toEqual([
			'Apfel: apple'
		]);
	});
});

describe('glossary lookup', () => {
	it('wins over the word lists, whatever the case', () => {
		const dictionary = createDictionary({
			decks: [{ level: 'A1', topic: 't', words: [noun('Essen', 'das')] }],
			grammar: [],
			glossary: [{ form: 'essen', base: 'essen', meaning: 'to eat; food', reviewed: true }],
			released: []
		});

		expect(dictionary.lookup('Essen')).toEqual([{ base: 'essen', meaning: 'to eat; food' }]);
	});
});
