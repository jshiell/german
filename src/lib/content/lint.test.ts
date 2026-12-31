import { describe, expect, it } from 'vitest';
import { lintContent } from '#lib/content/lint.ts';
import type { Level, Content, GrammarPoint } from '#lib/content/schema.ts';

const word = {
	id: 'brot',
	lemma: 'Brot',
	pos: 'noun' as const,
	article: 'das' as const,
	gloss: 'bread',
	example: { de: 'Ich esse Brot.', en: 'I eat bread.' },
	reviewed: true
};

const point: GrammarPoint = {
	id: 'sein-present',
	level: 'A1',
	title: 'sein',
	explanation: 'sein is irregular.',
	reviewed: true,
	items: [
		{
			id: 'sein-present-ich',
			type: 'typed',
			sentence: 'Ich ___ müde.',
			translation: 'I am tired.',
			accepted: ['bin'],
			reviewed: true
		}
	]
};

function contentWith(parts: Partial<Content>): Content {
	return { decks: [], grammar: [], released: [], ...parts };
}

describe('explanation paragraphs', () => {
	const withExplanation = (explanation: string) =>
		contentWith({ grammar: [{ ...point, explanation }] });
	const order = { A1: { points: ['sein-present'] } };

	it('flags a paragraph of 301 characters', () => {
		expect(lintContent(withExplanation('x'.repeat(301)), order)).toEqual([
			{
				file: 'a1/grammar/sein-present.json',
				path: 'explanation',
				message: 'an explanation paragraph is 301 characters; the limit is 300'
			}
		]);
	});

	it('accepts 300 characters', () => {
		expect(lintContent(withExplanation('x'.repeat(300)), order)).toEqual([]);
	});

	it('does not count the stars that mark German', () => {
		expect(lintContent(withExplanation(`*${'x'.repeat(300)}*`), order)).toEqual([]);
	});

	it.each(['a *b', 'a ** b', 'a*b**c*', 'a * b* c', 'a *b\n\nc* d'])(
		'flags a star that does not mark German in a pair: %j',
		(explanation) => {
			expect(lintContent(withExplanation(explanation), order)).toContainEqual({
				file: 'a1/grammar/sein-present.json',
				path: 'explanation',
				message: 'German is marked in pairs, as *der Tisch*, within one paragraph'
			});
		}
	);

	it('flags German that is not marked, once for each word', () => {
		const text = 'Say der Tisch, not der Stuhl.';

		expect(lintContent(withExplanation(text), order)).toEqual([
			{
				file: 'a1/grammar/sein-present.json',
				path: 'explanation',
				message: '“der” is German and is not marked, as *der Tisch*'
			}
		]);
	});

	it('counts each paragraph on its own', () => {
		const text = `${'x'.repeat(200)}\n\n${'y'.repeat(200)}`;

		expect(lintContent(withExplanation(text), order)).toEqual([]);
	});
});

describe('sentence-start gaps', () => {
	const order = { A1: { points: ['sein-present'] } };
	const withItem = (item: Record<string, unknown>) =>
		contentWith({
			grammar: [{ ...point, items: [{ ...point.items[0], ...item } as GrammarPoint['items'][0]] }]
		});

	it('flags a lower-case accepted answer', () => {
		const errors = lintContent(withItem({ sentence: '___ du müde?', accepted: ['bist'] }), order);

		expect(errors).toEqual([
			{
				file: 'a1/grammar/sein-present.json',
				path: 'items.0',
				message: 'the gap starts the sentence, so every answer option starts with a capital'
			}
		]);
	});

	it('flags a lower-case distractor', () => {
		const choice = {
			type: 'choice',
			sentence: '___ du müde?',
			accepted: ['Bist'],
			distractors: ['bin']
		};

		expect(lintContent(withItem(choice), order)).toHaveLength(1);
	});

	it('accepts capitalised options', () => {
		expect(lintContent(withItem({ sentence: '___ du müde?', accepted: ['Bist'] }), order)).toEqual(
			[]
		);
	});

	it('leaves an order item alone', () => {
		const item = {
			id: 'sein-present-order',
			type: 'order' as const,
			translation: 'I am tired.',
			tiles: ['müde', 'ich', 'bin'],
			accepted: ['ich bin müde.'],
			reviewed: true
		};

		expect(lintContent(contentWith({ grammar: [{ ...point, items: [item] }] }), order)).toEqual([]);
	});

	it('allows lower case when the gap is mid-sentence', () => {
		expect(lintContent(withItem({ accepted: ['bin'] }), order)).toEqual([]);
	});
});

describe('order', () => {
	const food = { level: 'A1' as const, topic: 'food', words: [word] };

	it('flags a deck of a level with no order entry', () => {
		expect(lintContent(contentWith({ decks: [food] }), {})).toEqual([
			{
				file: 'a1/words/food.json',
				path: 'order.A1.decks',
				message: 'deck "food" is not listed in the order'
			}
		]);
	});

	it('flags a deck missing from a non-empty list', () => {
		const errors = lintContent(contentWith({ decks: [food] }), { A1: { decks: ['drinks'] } });

		expect(errors.map((e) => e.file)).toEqual(['a1/words/food.json']);
	});

	it('flags a point missing from the order', () => {
		expect(lintContent(contentWith({ grammar: [point] }), { A1: { decks: ['food'] } })).toEqual([
			{
				file: 'a1/grammar/sein-present.json',
				path: 'order.A1.points',
				message: 'point "sein-present" is not listed in the order'
			}
		]);
	});

	it('accepts fully listed content', () => {
		const order = { A1: { decks: ['food'], points: ['sein-present'] } };

		expect(lintContent(contentWith({ decks: [food], grammar: [point] }), order)).toEqual([]);
	});

	it('skips the rule when levels.json was unreadable', () => {
		expect(lintContent(contentWith({ decks: [food], grammar: [point] }), undefined)).toEqual([]);
	});
});

describe('definition coverage', () => {
	const content = contentWith({
		decks: [
			{
				level: 'A1',
				topic: 'food',
				words: [
					{
						id: 'brot',
						lemma: 'Brot',
						pos: 'noun',
						article: 'das',
						plural: 'Brote',
						gloss: 'bread',
						example: { de: 'Brot ist gut.', en: 'x' },
						reviewed: true
					}
				]
			}
		],
		grammar: [
			{
				id: 'sein',
				level: 'A1',
				title: 't',
				explanation: 'e',
				reviewed: true,
				items: [
					{
						id: 'sein-1',
						type: 'typed',
						sentence: 'Brot ___ alt. (sein)',
						translation: 'x',
						accepted: ['war'],
						reviewed: true
					}
				]
			}
		]
	});
	const messages = (glossed?: Level[]) =>
		lintContent(content, undefined, glossed).map((e) => `${e.file} ${e.path}: ${e.message}`);

	it('names each word of a glossed level that has no definition, once', () => {
		expect(messages(['A1'])).toEqual([
			'a1/words/food.json words.0: no definition for "das"',
			'a1/words/food.json words.0: no definition for "die"',
			'a1/words/food.json words.0: no definition for "ist"',
			'a1/words/food.json words.0: no definition for "gut"',
			'a1/grammar/sein.json items.0: no definition for "alt"',
			'a1/grammar/sein.json items.0: no definition for "war"'
		]);
	});

	it('passes a level that is not listed', () => {
		expect(messages()).toEqual([]);
		expect(messages(['A2'])).toEqual([]);
	});
});

describe('definition coverage of order items', () => {
	it('names an undefined word of an accepted sentence', () => {
		const item = {
			id: 'sein-present-order',
			type: 'order' as const,
			translation: 'I am tired.',
			tiles: ['bin', 'ich'],
			accepted: ['Bin ich?'],
			reviewed: true
		};

		const errors = lintContent(contentWith({ grammar: [{ ...point, items: [item] }] }), undefined, [
			'A1'
		]);

		expect(errors.map((e) => `${e.path}: ${e.message}`)).toEqual([
			'items.0: no definition for "Bin"',
			'items.0: no definition for "ich"'
		]);
	});
});

describe('gap hint words', () => {
	const item = {
		id: 'sein-present-ich',
		type: 'typed' as const,
		sentence: 'Ich ___ müde. (sein, blorp)',
		translation: 'I am tired.',
		accepted: ['bin'],
		reviewed: true
	};
	const messages = (sentence: string) =>
		lintContent(
			contentWith({ grammar: [{ ...point, items: [{ ...item, sentence }] }] }),
			undefined
		).map((e) => `${e.file} ${e.path}: ${e.message}`);

	it('names a hint word that is in neither list', () => {
		expect(messages(item.sentence)).toEqual([
			'a1/grammar/sein-present.json items.0: hint word "blorp" is in neither list in src/lib/glossary/cue.ts'
		]);
	});

	it('passes listed words', () => {
		expect(messages('Ich ___ müde. (sein)')).toEqual([]);
	});
});
