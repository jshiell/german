import { describe, expect, it } from 'vitest';
import type { Word } from '#lib/content/schema.ts';
import type { FlashCard } from '#lib/flashcards/cards.ts';
import {
	listenAvailable,
	markForms,
	markHeard,
	markTyped,
	typedAvailable
} from '#lib/flashcards/typed.ts';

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

	it.each([['der Tsich'], ['Tisc']])('reports %j as a near miss, still wrong', (answer) => {
		expect(markTyped(tisch, answer)).toEqual({
			outcome: 'wrong',
			rules: [],
			expected: 'der Tisch',
			nearMiss: true
		});
	});

	it('reports no near miss for a wrong article or a slip in an alternative', () => {
		const team = enDe(word({ lemma: 'Mannschaft', article: 'die', alternatives: ['das Team'] }));
		expect(markTyped(tisch, 'die Tisch').nearMiss).toBeUndefined();
		expect(markTyped(team, 'das Taem').nearMiss).toBeUndefined();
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

describe('markTyped with a final mark', () => {
	const morgen = enDe(
		word({ id: 'morgen', lemma: 'Guten Morgen', pos: 'phrase', alternatives: ['Morgen!'] })
	);

	it.each([
		['Guten Morgen!', 'Guten Morgen'],
		['Guten Morgen. ', 'Guten Morgen'],
		['Guten Morgen ?!', 'Guten Morgen'],
		['Morgen', 'Morgen']
	])('takes %j', (answer, expected) => {
		expect(markTyped(morgen, answer)).toEqual({ outcome: 'correct', rules: [], expected });
	});
});

describe('typedAvailable', () => {
	it('is offered where the answer is German: English to German and verb forms', () => {
		expect(typedAvailable(tisch)).toBe(true);
		expect(typedAvailable({ ...tisch, direction: 'forms' })).toBe(true);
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

describe('markForms', () => {
	const formsCard = (present: string[], past: string[], perfect: string[]): FlashCard => ({
		...enDe(word({ pos: 'verb', forms: { present, past, perfect, reviewed: true } })),
		direction: 'forms'
	});
	const gehen = formsCard(['geht'], ['ging'], ['ist gegangen']);
	const outcomes = (card: FlashCard, answers: string[]) =>
		markForms(card, answers).results.map(({ result }) => result.outcome);

	it('marks each box against its own form', () => {
		const marked = markForms(gehen, ['geht', 'gehte', 'ist gegangen']);

		expect(marked.results.map(({ answer, result }) => [answer, result.outcome])).toEqual([
			['geht', 'correct'],
			['gehte', 'wrong'],
			['ist gegangen', 'correct']
		]);
		expect(marked.grade).toBe('again');
	});

	it('grades all right as Good', () => {
		expect(markForms(gehen, ['geht', 'ging', 'ist gegangen']).grade).toBe('good');
	});

	it('ignores a leading er, sie or es and shows the answer without it', () => {
		const marked = markForms(gehen, ['  Er geht ', 'sie ging', 'ES ist gegangen']);

		expect(marked.results.map(({ answer }) => answer)).toEqual(['geht', 'ging', 'ist gegangen']);
		expect(marked.grade).toBe('good');
	});

	it('counts a bare pronoun as a blank box', () => {
		const [first] = markForms(gehen, ['er', 'ging', 'ist gegangen']).results;

		expect(first).toMatchObject({ answer: '', result: { outcome: 'wrong' } });
	});

	it('ignores a final mark and reports the answer without it', () => {
		const marked = markForms(gehen, ['er geht.', 'ging!', 'ist gegangen?']);

		expect(marked.results.map(({ answer, result }) => [answer, result.outcome])).toEqual([
			['geht', 'correct'],
			['ging', 'correct'],
			['ist gegangen', 'correct']
		]);
	});

	it('counts a pronoun with only a mark as a blank box', () => {
		const [first] = markForms(gehen, ['er.', 'ging', 'ist gegangen']).results;

		expect(first).toMatchObject({ answer: '', result: { outcome: 'wrong' } });
	});

	it('does not cut a form that only starts like a pronoun', () => {
		const card = formsCard(['sieht'], ['erfand'], ['hat erfunden']);

		expect(outcomes(card, ['sieht', 'erfand', 'hat erfunden'])).toEqual([
			'correct',
			'correct',
			'correct'
		]);
	});

	it('accepts any listed spelling', () => {
		const card = formsCard(['hängt'], ['hing'], ['hat gehangen', 'ist gehangen']);

		expect(outcomes(card, ['hängt', 'hing', 'ist gehangen'])).toEqual([
			'correct',
			'correct',
			'correct'
		]);
	});

	it('accepts ae for ä with a note', () => {
		const card = formsCard(['fährt'], ['fuhr'], ['ist gefahren']);

		expect(markForms(card, ['faehrt', 'fuhr', 'ist gefahren']).results[0]?.result).toMatchObject({
			outcome: 'accepted-with-note',
			rules: ['ae-for-ä']
		});
	});
});

describe('listenAvailable', () => {
	it.each([
		['en-de', true],
		['de-en', false],
		['forms', false]
	] as const)('%s: %s', (direction, available) => {
		expect(listenAvailable({ ...tisch, direction })).toBe(available);
	});
});

describe('markHeard', () => {
	const other = (lemma: string, alternatives: string[]) =>
		enDe(word({ lemma, pos: 'other', alternatives }));

	it('reports a near miss in dictation', () => {
		expect(markHeard(tisch, 'der Tsich').nearMiss).toBe(true);
	});

	it.each([['der Tisch'], ['Tisch']])('accepts %j', (answer) => {
		expect(markHeard(tisch, answer).outcome).toBe('correct');
	});

	it.each([
		[other('sodass', ['so dass']), 'so dass'],
		[other('entweder ... oder', ['entweder … oder', 'entweder oder']), 'entweder oder']
	])('accepts another spelling of what was said: %#', (card, answer) => {
		expect(markHeard(card, answer).outcome).toBe('correct');
	});

	it('rejects the noun under an article that was not said', () => {
		const chef = enDe(
			word({ lemma: 'Vorgesetzte', article: 'der', alternatives: ['die Vorgesetzte'] })
		);

		expect(markTyped(chef, 'die Vorgesetzte').outcome).toBe('correct');
		expect(markHeard(chef, 'die Vorgesetzte').outcome).toBe('wrong');
		expect(markHeard(chef, 'der Vorgesetzte').outcome).toBe('correct');
		expect(markHeard(chef, 'Vorgesetzte').outcome).toBe('correct');
	});

	it('rejects another word with the same meaning', () => {
		const team = enDe(word({ lemma: 'Mannschaft', article: 'die', alternatives: ['das Team'] }));

		expect(markTyped(team, 'das Team').outcome).toBe('correct');
		expect(markHeard(team, 'das Team').outcome).toBe('wrong');
		expect(markHeard(team, 'Team').outcome).toBe('wrong');
	});
});
