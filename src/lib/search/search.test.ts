import { describe, expect, it } from 'vitest';
import type { Content, Deck, GrammarPoint, Word } from '#lib/content/schema.ts';
import { createSearch, statusText } from '#lib/search/search.ts';

const word = (lemma: string, overrides: Partial<Word> = {}): Word => ({
	id: lemma,
	lemma,
	pos: 'other',
	gloss: 'x',
	example: { de: 'x', en: 'x' },
	reviewed: true,
	...overrides
});

const deck = (words: Word[], level: Deck['level'] = 'A1', topic = 'food'): Deck => ({
	level,
	topic,
	words
});

const content = (overrides: Partial<Content>): Content => ({
	decks: [],
	grammar: [],
	released: [],
	...overrides
});

const lemmas = (query: string, ...words: Word[]) =>
	createSearch(content({ decks: [deck(words)] }))(query).words.items.map((hit) => hit.word.lemma);

describe('matching words', () => {
	const bread = word('Brot', { gloss: 'bread' });

	it('finds a word by part of its lemma or gloss, in any case', () => {
		expect(lemmas('BRO', bread)).toEqual(['Brot']);
		expect(lemmas('Read', bread)).toEqual(['Brot']);
		expect(lemmas('milk', bread)).toEqual([]);
	});

	it('says where each word was found, with the total', () => {
		const search = createSearch(content({ decks: [deck([bread], 'B1', 'shop')] }));

		expect(search('brot').words).toEqual({
			items: [{ word: bread, level: 'B1', topic: 'shop' }],
			total: 1
		});
	});
});

describe('umlauts and ß', () => {
	it('finds an umlaut typed without it or spelled out', () => {
		const tired = word('müde');

		expect(lemmas('mude', tired)).toEqual(['müde']);
		expect(lemmas('muede', tired)).toEqual(['müde']);
		expect(lemmas('MÜDE', tired)).toEqual(['müde']);
	});

	it('finds ß typed as ss, and the other way round', () => {
		expect(lemmas('strasse', word('Straße'))).toEqual(['Straße']);
		expect(lemmas('Kuß', word('Kuss'))).toEqual(['Kuss']);
	});
});

describe('the other spellings of a word', () => {
	const bread = word('Brot', {
		pos: 'noun',
		article: 'das',
		plural: 'Brote',
		alternatives: ['der Laib']
	});
	const drink = word('trinken', { pos: 'verb', gloss: 'to drink' });
	const go = word('gehen', {
		pos: 'verb',
		forms: {
			present: ['geht'],
			past: ['ging'],
			perfect: ['ist gegangen'],
			reviewed: true
		}
	});

	it.each([
		['das Brot', bread],
		['die Brote', bread],
		['der Brot', bread],
		['Laib', bread],
		['der Laib', bread],
		['to drink', drink],
		['the drink', drink],
		['geht', go],
		['ging', go],
		['gegangen', go],
		['ist gegangen', go]
	])('finds "%s"', (query, expected) => {
		expect(lemmas(query, bread, drink, go)).toContain(expected.lemma);
	});

	it.each(['Das stimmt', 'die Verantwortung übernehmen'])(
		'ranks "%s", a lemma that starts with an article, as a whole term',
		(lemma) => {
			const bare = lemma.replace(/^\S+ /, '');
			const other = word('other', { gloss: `${bare} nicht` });

			expect(lemmas(lemma, other, word(lemma))[0]).toBe(lemma);
		}
	);

	it('keeps a leading article that is all that was typed', () => {
		expect(lemmas('die', word('sterben', { gloss: 'to die' }))).toEqual(['sterben']);
	});

	it('splits a gloss into meanings, without its bracketed notes', () => {
		const than = word('als', { gloss: 'than / when (once, past)' });

		expect(lemmas('than', than)).toEqual(['als']);
		expect(lemmas('when', than)).toEqual(['als']);
		expect(lemmas('past', than)).toEqual([]);
		expect(lemmas('than / when', than)).toEqual([]);
	});
});

describe('the order of words', () => {
	const across = (query: string, a1: Word, a2: Word) =>
		createSearch(content({ decks: [deck([a1], 'A1'), deck([a2], 'A2')] }))(query).words.items.map(
			(hit) => hit.word.lemma
		);
	const man = [word('Mann', { gloss: 'man' }), word('man', { gloss: 'one' })] as const;

	it('puts a German word before a meaning that matches as well', () => {
		expect(across('man', ...man)).toEqual(['man', 'Mann']);
	});

	it.each([
		['the man', ...man],
		[' The  man', ...man],
		['to tour', word('reisen', { gloss: 'to tour' }), word('tour')]
	])('keeps the level order for "%s", which is English', (query, a1, a2) => {
		expect(across(query, a1, a2)).toEqual([a1.lemma, a2.lemma]);
	});

	it('keeps an exact meaning above a German word that only starts with the query', () => {
		expect(across('man', man[0], word('manchmal', { gloss: 'sometimes' }))).toEqual([
			'Mann',
			'manchmal'
		]);
	});

	it('puts a whole term before a word prefix before any other part', () => {
		const words = [word('Landhaus'), word('Haustür'), word('Haus'), word('im Haus bleiben')];

		expect(lemmas('haus', ...words)).toEqual(['Haus', 'Haustür', 'im Haus bleiben', 'Landhaus']);
	});

	it('puts a match with the accents as typed first', () => {
		const search = createSearch(
			content({ decks: [deck([word('schön')], 'A1'), deck([word('schon')], 'B1')] })
		);

		expect(search('schon').words.items.map((hit) => hit.word.lemma)).toEqual(['schon', 'schön']);
	});

	it('ranks a whole form above a part of one, whatever the level', () => {
		const perfect = (lemma: string, form: string) =>
			word(lemma, {
				pos: 'verb',
				forms: { present: ['x'], past: ['x'], perfect: [form], reviewed: true }
			});
		const search = createSearch(
			content({
				decks: [
					deck([perfect('ausgehen', 'ist ausgegangen')], 'A1'),
					deck([perfect('gehen', 'ist gegangen')], 'B2')
				]
			})
		);

		expect(search('gegangen').words.items.map((hit) => hit.word.lemma)).toEqual([
			'gehen',
			'ausgehen'
		]);
		expect(search('gang').words.items.map((hit) => hit.word.lemma)).toEqual(['ausgehen', 'gehen']);
	});

	it('orders equal matches by level, then as the decks give them', () => {
		const search = createSearch(
			content({
				decks: [
					deck([word('Haus eins')], 'B1'),
					deck([word('Haus zwei')], 'A1'),
					deck([word('Haus drei')], 'B1'),
					deck([word('Haus vier')], 'A2')
				]
			})
		);

		expect(search('haus').words.items.map((hit) => hit.word.lemma)).toEqual([
			'Haus zwei',
			'Haus vier',
			'Haus eins',
			'Haus drei'
		]);
	});
});

describe('grammar points', () => {
	const point = (
		title: string,
		explanation = 'x',
		level: GrammarPoint['level'] = 'A1'
	): GrammarPoint => ({ id: title, level, title, explanation, reviewed: true, items: [] });
	const titles = (query: string, ...grammar: GrammarPoint[]) =>
		createSearch(content({ grammar }))(query).points.items.map((found) => found.title);

	it('matches a title anywhere and an explanation only where a word starts', () => {
		const order = point('Word order', 'The verb comes second.');

		expect(titles('rde', order)).toEqual(['Word order']);
		expect(titles('seco', order)).toEqual(['Word order']);
		expect(titles('econd', order)).toEqual([]);
	});

	it('reads an explanation without its marks of German', () => {
		const cases = point('Cases', 'It takes *den*.');

		expect(titles('takes den', cases)).toEqual(['Cases']);
	});

	it('puts title matches first, a word start before the middle of one, then by level', () => {
		const grammar = [
			point('Cases', 'When the order matters.'),
			point('Reordering', 'x', 'A1'),
			point('Order in B1', 'x', 'B1'),
			point('Order in A2', 'x', 'A2')
		];

		expect(titles('order', ...grammar)).toEqual([
			'Order in A2',
			'Order in B1',
			'Reordering',
			'Cases'
		]);
	});
});

describe('how much is shown', () => {
	const many = (count: number, lemma: string) =>
		Array.from({ length: count }, (_, i) => word(`${lemma} ${i}`));
	const points = (count: number): GrammarPoint[] =>
		Array.from({ length: count }, (_, i) => ({
			id: `p${i}`,
			level: 'A1',
			title: `Haus ${i}`,
			explanation: 'x',
			reviewed: true,
			items: []
		}));
	const run = (query: string, words: number, grammar: number) =>
		createSearch(content({ decks: [deck(many(words, 'Haus'))], grammar: points(grammar) }))(query);

	it('finds nothing for one character', () => {
		const results = run(' h ', 3, 3);

		expect(results.words.total).toBe(0);
		expect(results.points.total).toBe(0);
		expect(statusText(results)).toBe('');
	});

	it('caps words at 20 and points at 10, keeping the full totals', () => {
		const results = run('haus', 25, 12);

		expect([results.words.items.length, results.words.total]).toEqual([20, 25]);
		expect([results.points.items.length, results.points.total]).toEqual([10, 12]);
	});

	it.each([
		[0, 0, 'No matches'],
		[1, 0, '1 word'],
		[2, 0, '2 words'],
		[0, 1, '1 grammar point'],
		[3, 2, '3 words, 2 grammar points'],
		[25, 0, 'Showing 20 of 25 words. Type more to narrow.'],
		[0, 12, 'Showing 10 of 12 grammar points. Type more to narrow.'],
		[25, 1, 'Showing 20 of 25 words. Type more to narrow. 1 grammar point.'],
		[
			25,
			12,
			'Showing 20 of 25 words. Type more to narrow. Showing 10 of 12 grammar points. Type more to narrow.'
		]
	])('says what %i words and %i points come to', (words, grammar, expected) => {
		expect(statusText(run('haus', words, grammar))).toBe(expected);
	});
});

describe('glossary definitions', () => {
	const bin = { form: 'bin', base: 'sein, ich form', meaning: 'am', reviewed: true };
	const tur = { form: 'Tür', meaning: 'door', reviewed: true };
	const run = (query: string, words: Word[] = []) =>
		createSearch(content({ decks: [deck(words)], glossary: [bin, tur] }))(query);

	it('gives the definition of the exact form typed, in any case', () => {
		expect(run(' Bin ').definition).toEqual(bin);
		expect(run('tür'.normalize('NFD')).definition).toEqual(tur);
		expect(run('bi').definition).toBeUndefined();
		expect(run('tur').definition).toBeUndefined();
	});

	it('counts the definition in the status line', () => {
		expect(statusText(run('bin'))).toBe('1 definition');
		expect(statusText(run('bin', [word('binden')]))).toBe('1 word, 1 definition');
	});
});
