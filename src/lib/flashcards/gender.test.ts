import { describe, expect, it } from 'vitest';
import type { Deck, Word } from '#lib/content/schema.ts';
import {
	afterAnswer,
	checkGender,
	genderKey,
	genderPattern,
	genderPrompts,
	missedFirst,
	type GenderPrompt
} from '#lib/flashcards/gender.ts';
import type { ReviewLogEntry } from '#lib/progress/schema.ts';

const word = (overrides: Partial<Word>): Word => ({
	id: 'x',
	lemma: 'x',
	pos: 'noun',
	gloss: 'x',
	example: { de: 'x', en: 'x' },
	reviewed: true,
	...overrides
});

const deck = (words: Word[]): Deck => ({ level: 'A1', topic: 'food', words });

describe('genderPrompts', () => {
	it('gives one prompt per noun, in deck order', () => {
		const prompts = genderPrompts(
			deck([
				word({ id: 'brot', lemma: 'Brot', article: 'das' }),
				word({ id: 'trinken', lemma: 'trinken', pos: 'verb' }),
				word({ id: 'milch', lemma: 'Milch', article: 'die' })
			])
		);
		expect(prompts.map((prompt) => [prompt.lemma, prompt.article])).toEqual([
			['Brot', 'das'],
			['Milch', 'die']
		]);
	});

	it('gives none for a deck without nouns', () => {
		expect(genderPrompts(deck([word({ pos: 'verb' })]))).toEqual([]);
	});
});

describe('checkGender', () => {
	const [prompt] = genderPrompts(deck([word({ id: 'brot', lemma: 'Brot', article: 'das' })]));

	it('accepts the right article', () => {
		expect(checkGender(prompt!, 'das')).toEqual({ outcome: 'correct', expected: 'das' });
	});

	it('reports the expected article for a wrong choice', () => {
		expect(checkGender(prompt!, 'der')).toEqual({ outcome: 'wrong', expected: 'das' });
	});
});

const prompt = (wordId: string): GenderPrompt => ({ wordId, lemma: wordId, article: 'das' });

describe('genderKey', () => {
	it('names the drill answers for a word', () => {
		expect(genderKey('brot')).toBe('gender:brot');
	});
});

describe('missedFirst', () => {
	const prompts = [prompt('brot'), prompt('milch'), prompt('haus'), prompt('kind')];
	const entry = (key: string, at: number, grade: ReviewLogEntry['grade']) => ({ key, at, grade });
	const order = (log: ReviewLogEntry[]) => missedFirst(prompts, log).map(({ wordId }) => wordId);

	it('puts the nouns last answered wrong first, each group in deck order', () => {
		const log = [entry('gender:kind', 1, 'again'), entry('gender:milch', 2, 'again')];

		expect(order(log)).toEqual(['milch', 'kind', 'brot', 'haus']);
	});

	it('forgets a miss followed by a right answer, whatever the order of the log', () => {
		const log = [entry('gender:milch', 2, 'good'), entry('gender:milch', 1, 'again')];

		expect(order(log)).toEqual(['brot', 'milch', 'haus', 'kind']);
	});

	it('takes the later of two entries with the same time', () => {
		const log = [
			entry('gender:milch', 1, 'good'),
			entry('gender:milch', 1, 'again'),
			entry('gender:haus', 1, 'again'),
			entry('gender:haus', 1, 'good')
		];

		expect(order(log)).toEqual(['milch', 'brot', 'haus', 'kind']);
	});

	it('takes no notice of card answers', () => {
		expect(order([entry('card:milch:de-en', 1, 'again')])).toEqual([
			'brot',
			'milch',
			'haus',
			'kind'
		]);
	});
});

describe('afterAnswer', () => {
	it('drops the noun answered right', () => {
		expect(afterAnswer(['brot', 'milch'], true)).toEqual(['milch']);
	});

	it('sends a miss to the end', () => {
		expect(afterAnswer(['brot', 'milch', 'haus'], false)).toEqual(['milch', 'haus', 'brot']);
	});

	it('brings back the only noun left at once', () => {
		expect(afterAnswer(['brot'], false)).toEqual(['brot']);
	});
});

describe('genderPattern', () => {
	it.each([
		['die', 'Zeitung', 'ung'],
		['die', 'Freiheit', 'heit'],
		['die', 'Möglichkeit', 'keit'],
		['die', 'Mannschaft', 'schaft'],
		['die', 'Station', 'ion'],
		['die', 'Universität', 'tät'],
		['das', 'Mädchen', 'chen'],
		['das', 'Parlament', 'ment']
	] as const)('names the ending that makes %s %s', (article, lemma, ending) => {
		expect(genderPattern({ wordId: 'x', lemma, article })).toEqual({ ending, article });
	});

	it.each([
		['der', 'Kuchen'],
		['der', 'Sprung'],
		['der', 'Moment'],
		['das', 'Brot']
	] as const)('has nothing to say about %s %s', (article, lemma) => {
		expect(genderPattern({ wordId: 'x', lemma, article })).toBeUndefined();
	});
});
