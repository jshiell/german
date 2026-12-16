import { describe, expect, it } from 'vitest';
import type { Word } from '#lib/content/schema.ts';
import type { FlashCard } from '#lib/flashcards/cards.ts';
import { autoGrade, markTyped, typedAvailable } from '#lib/flashcards/typed.ts';

const word = (overrides: Partial<Word>): Word => ({
	id: 'x',
	lemma: 'x',
	pos: 'noun',
	gloss: 'x',
	example: { de: 'x', en: 'x' },
	reviewed: true,
	...overrides
});

const enDe = (w: Word): FlashCard => ({
	key: `card:${w.id}:en-de`,
	direction: 'en-de',
	front: w.gloss,
	back: w.lemma,
	word: w
});

const tisch = enDe(word({ id: 'tisch', lemma: 'Tisch', article: 'der', gloss: 'table' }));
const trinken = enDe(word({ id: 'trinken', lemma: 'trinken', pos: 'verb', gloss: 'to drink' }));
const tuer = enDe(word({ id: 'tuer', lemma: 'Tür', article: 'die', gloss: 'door' }));

describe('markTyped', () => {
	it.each([
		['der Tisch', 'correct'],
		['Tisch', 'correct'],
		['die Tisch', 'wrong']
	])('noun answer %j is %s', (answer, outcome) => {
		expect(markTyped(tisch, answer).outcome).toBe(outcome);
	});

	it.each([
		['tisch', 'Tisch'],
		['der tisch', 'der Tisch'],
		['Der Tisch', 'der Tisch']
	])('noun answer %j differs only in case: accepted with a note', (answer, expected) => {
		expect(markTyped(tisch, answer)).toEqual({
			outcome: 'accepted-with-note',
			rules: ['case'],
			expected
		});
	});

	it('accepts the lemma only for a verb', () => {
		expect(markTyped(trinken, 'trinken').outcome).toBe('correct');
		expect(markTyped(trinken, 'zu trinken').outcome).toBe('wrong');
	});

	it('shows the article form as the expected answer for a noun', () => {
		expect(markTyped(tisch, 'Stuhl').expected).toBe('der Tisch');
	});

	it('accepts ue for ü with a note', () => {
		const result = markTyped(tuer, 'Tuer');
		expect(result.outcome).toBe('accepted-with-note');
		expect(result.rules).toEqual(['ue-for-ü']);
	});
});

describe('autoGrade', () => {
	it.each([
		['correct', 'good'],
		['accepted-with-note', 'good'],
		['wrong', 'again']
	] as const)('%s grades %s', (outcome, grade) => {
		expect(autoGrade({ outcome, rules: [], expected: 'x' })).toBe(grade);
	});
});

describe('typedAvailable', () => {
	it('is offered on English to German cards only', () => {
		expect(typedAvailable(tisch)).toBe(true);
		expect(typedAvailable({ ...tisch, direction: 'de-en' })).toBe(false);
	});
});

describe('markTyped with alternatives', () => {
	const mannschaft = enDe(
		word({
			id: 'mannschaft',
			lemma: 'Mannschaft',
			article: 'die',
			gloss: 'team',
			alternatives: ['das Team']
		})
	);
	const deshalb = enDe(
		word({
			id: 'deshalb',
			lemma: 'deshalb',
			pos: 'adverb',
			gloss: 'therefore',
			alternatives: ['deswegen']
		})
	);

	it.each(['die Mannschaft', 'Mannschaft', 'das Team', 'Team'])(
		'accepts %j for a noun',
		(answer) => {
			expect(markTyped(mannschaft, answer).outcome).toBe('correct');
		}
	);

	it('accepts a bare alternative for a word without an article', () => {
		expect(markTyped(deshalb, 'deswegen').outcome).toBe('correct');
	});

	it('still expects the article and lemma for a wrong answer', () => {
		expect(markTyped(mannschaft, 'Gruppe')).toEqual({
			outcome: 'wrong',
			rules: [],
			expected: 'die Mannschaft'
		});
	});

	it('notes a case-only difference from an alternative', () => {
		expect(markTyped(mannschaft, 'das team')).toEqual({
			outcome: 'accepted-with-note',
			rules: ['case'],
			expected: 'das Team'
		});
	});
});
