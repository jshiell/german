import { describe, expect, it } from 'vitest';
import type { Content, GrammarPoint, Word } from '#lib/content/schema.ts';
import { selectReviewed } from '#lib/content/reviewed.ts';

function word(id: string, reviewed: boolean): Word {
	return {
		id,
		lemma: id,
		pos: 'verb',
		gloss: id,
		example: { de: 'x', en: 'x' },
		reviewed
	};
}

function point(id: string, reviewed: boolean, itemReviewed: boolean[]): GrammarPoint {
	return {
		id,
		level: 'A1',
		title: id,
		explanation: id,
		reviewed,
		items: itemReviewed.map((r, i) => ({
			id: `${id}-${i}`,
			type: 'typed' as const,
			sentence: 'Ich ___.',
			translation: 'I.',
			accepted: ['x'],
			reviewed: r
		}))
	};
}

describe('selectReviewed', () => {
	it('drops unreviewed words and items', () => {
		const content: Content = {
			decks: [{ level: 'A1', topic: 'food', words: [word('essen', true), word('trinken', false)] }],
			grammar: [point('sein', true, [true, false])],
			released: []
		};

		const result = selectReviewed(content);

		expect(result.decks[0]?.words.map((w) => w.id)).toEqual(['essen']);
		expect(result.grammar[0]?.items.map((i) => i.id)).toEqual(['sein-0']);
	});

	it('drops a deck or point left with nothing, and every item of an unreviewed point', () => {
		const content: Content = {
			decks: [{ level: 'A1', topic: 'food', words: [word('essen', false)] }],
			grammar: [point('sein', false, [true]), point('haben', true, [false])],
			released: ['A1']
		};

		const result = selectReviewed(content);

		expect(result.decks).toEqual([]);
		expect(result.grammar).toEqual([]);
		expect(result.released).toEqual(['A1']);
	});
});

describe('selectReviewed verb forms', () => {
	const forms = (reviewed: boolean) => ({
		present: ['isst'],
		past: ['aß'],
		perfect: ['hat gegessen'],
		reviewed
	});
	const build = (reviewed: boolean) =>
		selectReviewed({
			decks: [
				{
					level: 'A1',
					topic: 'food',
					words: [{ ...word('essen', true), forms: forms(reviewed) }]
				}
			],
			grammar: [],
			released: []
		}).decks[0]?.words[0];

	it('removes unreviewed forms and keeps the word', () => {
		expect(build(false)).toEqual(word('essen', true));
	});

	it('keeps reviewed forms', () => {
		expect(build(true)?.forms).toEqual(forms(true));
	});
});

describe('selectReviewed glossary', () => {
	it('keeps reviewed entries only', () => {
		const entry = { form: 'ist', meaning: 'is', reviewed: true };
		const content: Content = {
			decks: [],
			grammar: [],
			glossary: [entry, { form: 'hat', meaning: 'has', reviewed: false }],
			released: []
		};

		expect(selectReviewed(content).glossary).toEqual([entry]);
	});
});
