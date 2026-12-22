import { describe, expect, it } from 'vitest';
import type { Content, Word } from '#lib/content/schema.ts';
import { createDictionary } from '#lib/glossary/dictionary.ts';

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
