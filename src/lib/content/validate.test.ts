import { describe, expect, it } from 'vitest';
import { validateContent } from '#lib/content/validate.ts';

const food = {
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
			example: { de: 'Ich esse Brot.', en: 'I eat bread.' },
			reviewed: false
		}
	]
};

describe('word files', () => {
	it('accepts a good word file', () => {
		const { errors, content } = validateContent([{ path: 'a1/words/food.json', data: food }]);

		expect(errors).toEqual([]);
		expect(content.decks).toHaveLength(1);
		expect(content.decks[0]?.words).toHaveLength(1);
	});

	it('rejects a word file with no level', () => {
		const noLevel = { topic: food.topic, words: food.words };

		const { errors } = validateContent([{ path: 'a1/words/food.json', data: noLevel }]);

		expect(errors).toHaveLength(1);
		expect(errors[0]).toMatchObject({ file: 'a1/words/food.json', path: 'level' });
	});
});
