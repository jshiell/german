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

const seinPoint = {
	id: 'sein-present',
	level: 'A1',
	title: 'sein in the present tense',
	explanation: 'sein is irregular: ich bin, du bist, er ist, wir sind.',
	reviewed: false,
	items: [
		{
			id: 'sein-present-ich',
			type: 'typed',
			sentence: 'Ich ___ müde.',
			translation: 'I am tired.',
			accepted: ['bin'],
			reviewed: false
		}
	]
};

describe('grammar files', () => {
	it('accepts a good grammar file', () => {
		const { errors, content } = validateContent([
			{ path: 'a1/grammar/sein-present.json', data: seinPoint }
		]);

		expect(errors).toEqual([]);
		expect(content.grammar).toHaveLength(1);
	});

	it('rejects an item with no accepted answers', () => {
		const item = { ...seinPoint.items[0], accepted: [] };

		const { errors } = validateContent([
			{ path: 'a1/grammar/sein-present.json', data: { ...seinPoint, items: [item] } }
		]);

		expect(errors).toHaveLength(1);
		expect(errors[0]).toMatchObject({ path: 'items.0.accepted' });
	});

	it('rejects a point that the mixed practice page would shadow', () => {
		const { errors } = validateContent([
			{ path: 'a1/grammar/practice.json', data: { ...seinPoint, id: 'practice' } }
		]);

		expect(errors).toHaveLength(1);
		expect(errors[0]).toMatchObject({ path: 'id' });
	});
});

describe('id format', () => {
	const word = food.words[0];
	const item = seinPoint.items[0];

	it.each([
		['a word', 'a1/words/food.json', { ...food, words: [{ ...word, id: 'Brot' }] }, 'words.0.id'],
		['a point', 'a1/grammar/sein-present.json', { ...seinPoint, id: 'Sein_Present' }, 'id'],
		[
			'an item',
			'a1/grammar/sein-present.json',
			{ ...seinPoint, items: [{ ...item, id: 'ich bin' }] },
			'items.0.id'
		]
	])('rejects a malformed id on %s', (_name, path, data, errorPath) => {
		const { errors } = validateContent([{ path, data }]);

		expect(errors).toHaveLength(1);
		expect(errors[0]).toMatchObject({ path: errorPath });
	});
});

describe('released levels', () => {
	const reviewedFood = {
		...food,
		words: [{ ...food.words[0], reviewed: true }]
	};
	const reviewedPoint = {
		...seinPoint,
		reviewed: true,
		items: [{ ...seinPoint.items[0], reviewed: true }]
	};
	const released = { path: 'levels.json', data: { released: ['A1'] } };

	it('carries the released levels into content', () => {
		const { errors, content } = validateContent([released]);

		expect(errors).toEqual([]);
		expect(content.released).toEqual(['A1']);
	});

	it('defaults to no released levels without a levels file', () => {
		expect(validateContent([]).content.released).toEqual([]);
	});

	it('rejects an unknown released level', () => {
		const { errors } = validateContent([{ path: 'levels.json', data: { released: ['C1'] } }]);

		expect(errors).toHaveLength(1);
		expect(errors[0]).toMatchObject({ file: 'levels.json', path: 'released.0' });
	});

	it('lets an unreviewed word wait alone in its deck in a released level', () => {
		const { errors } = validateContent([released, { path: 'a1/words/food.json', data: food }]);

		expect(errors).toEqual([]);
	});

	it('lets an unreviewed word wait beside a reviewed one in a released level', () => {
		const cheese = { ...food.words[0], id: 'kaese', lemma: 'Käse', gloss: 'cheese' };
		const words = [reviewedFood.words[0], cheese];
		const { errors } = validateContent([
			released,
			{ path: 'a1/words/food.json', data: { ...food, words } }
		]);

		expect(errors).toEqual([]);
	});

	function releasedPoint(point: unknown) {
		return validateContent([released, { path: 'a1/grammar/sein-present.json', data: point }]);
	}

	it('accepts an unreviewed item beside a reviewed one in a released point', () => {
		const items = [
			reviewedPoint.items[0],
			{ ...seinPoint.items[0], id: 'sein-present-du', sentence: 'Du ___ müde.' }
		];

		expect(releasedPoint({ ...reviewedPoint, items }).errors).toEqual([]);
	});

	it('rejects a released point with no reviewed item, which a build would drop', () => {
		const { errors } = releasedPoint({ ...reviewedPoint, items: [seinPoint.items[0]] });

		expect(errors).toEqual([
			{
				file: 'a1/grammar/sein-present.json',
				path: 'items',
				message: 'A1 is released but this point has no reviewed item'
			}
		]);
	});

	it('rejects an unreviewed point in a released level', () => {
		const { errors } = releasedPoint({ ...reviewedPoint, reviewed: false });

		expect(errors).toHaveLength(1);
		expect(errors[0]).toMatchObject({ path: 'reviewed' });
	});

	it('accepts a released level whose content is all reviewed', () => {
		const { errors } = validateContent([
			released,
			{ path: 'a1/words/food.json', data: reviewedFood },
			{ path: 'a1/grammar/sein-present.json', data: reviewedPoint }
		]);

		expect(errors).toEqual([]);
	});

	it('allows unreviewed content in a level that is not released', () => {
		const { errors } = validateContent([
			{ path: 'levels.json', data: { released: ['A2'] } },
			{ path: 'a1/words/food.json', data: food }
		]);

		expect(errors).toEqual([]);
	});
});

describe('content order', () => {
	function deckFile(topic: string) {
		const word = { ...food.words[0], id: `${topic}-word`, gloss: `${topic} gloss` };
		return { path: `a1/words/${topic}.json`, data: { ...food, topic, words: [word] } };
	}
	const deckFiles = ['family', 'food', 'numbers'].map(deckFile);

	function levels(order: unknown) {
		return { path: 'levels.json', data: { released: [], order } };
	}

	it('puts listed decks first, in list order, and the rest in path order', () => {
		const { errors, content } = validateContent([
			...deckFiles,
			levels({ A1: { decks: ['numbers', 'food'] } })
		]);

		expect(errors).toEqual([]);
		expect(content.decks.map((deck) => deck.topic)).toEqual(['numbers', 'food', 'family']);
	});

	it('puts listed points first, in list order, and the rest in path order', () => {
		function pointFile(id: string) {
			const item = { ...seinPoint.items[0], id: `${id}-ich` };
			return { path: `a1/grammar/${id}.json`, data: { ...seinPoint, id, items: [item] } };
		}

		const { errors, content } = validateContent([
			...['accusative', 'haben-present', 'sein-present'].map(pointFile),
			levels({ A1: { points: ['sein-present', 'haben-present'] } })
		]);

		expect(errors).toEqual([]);
		expect(content.grammar.map((point) => point.id)).toEqual([
			'sein-present',
			'haben-present',
			'accusative'
		]);
	});

	it.each([
		['a deck', { A1: { decks: ['food', 'nope'] } }, 'order.A1.decks.1'],
		['a point', { A1: { points: ['nope'] } }, 'order.A1.points.0'],
		['a deck of another level', { A2: { decks: ['food'] } }, 'order.A2.decks.0']
	])('rejects a listed name with no file: %s', (_name, order, errorPath) => {
		const { errors } = validateContent([deckFile('food'), levels(order)]);

		expect(errors).toHaveLength(1);
		expect(errors[0]).toMatchObject({ file: 'levels.json', path: errorPath });
	});

	it('rejects a name listed twice and keeps the deck once', () => {
		const { errors, content } = validateContent([
			deckFile('food'),
			levels({ A1: { decks: ['food', 'food'] } })
		]);

		expect(errors).toHaveLength(1);
		expect(errors[0]).toMatchObject({ file: 'levels.json', path: 'order.A1.decks.1' });
		expect(content.decks).toHaveLength(1);
	});

	it('does not report a listed deck that already has its own error', () => {
		const broken = { ...deckFile('food'), data: { ...food, topic: 'food', level: 'Z9' } };

		const { errors } = validateContent([broken, levels({ A1: { decks: ['food'] } })]);

		expect(errors).toHaveLength(1);
		expect(errors[0]?.file).toBe('a1/words/food.json');
	});

	it('does not report a listed deck dropped for a duplicate id', () => {
		const twin = deckFile('family');
		twin.data.words[0] = { ...twin.data.words[0]!, id: 'food-word' };

		const { errors } = validateContent([
			...[deckFile('food'), twin],
			levels({ A1: { decks: ['food', 'family'] } })
		]);

		expect(errors).toHaveLength(1);
		expect(errors[0]?.file).toBe('a1/words/family.json');
	});

	it.each([
		['an unknown level', { C1: { decks: [] } }, 'order'],
		['an unknown key in a level', { A1: { words: [] } }, 'order.A1']
	])('rejects %s', (_name, order, errorPath) => {
		const { errors } = validateContent([levels(order)]);

		expect(errors).toHaveLength(1);
		expect(errors[0]).toMatchObject({ file: 'levels.json', path: errorPath });
	});
});

describe('file paths', () => {
	it.each([
		['a directory that disagrees with the level', 'a2/words/food.json', food, 'level'],
		['a filename that is not the topic', 'a1/words/drinks.json', food, 'topic'],
		['a filename that is not the point id', 'a1/grammar/sein.json', seinPoint, 'id'],
		['an unknown kind', 'a1/verbs/food.json', food, ''],
		['a path with no kind directory', 'food.json', food, '']
	])('rejects %s', (_name, path, data, errorPath) => {
		const { errors } = validateContent([{ path, data }]);

		expect(errors).toHaveLength(1);
		expect(errors[0]).toMatchObject({ file: path, path: errorPath });
	});
});

describe('duplicate ids', () => {
	it('rejects an id shared by files, naming the first file', () => {
		const point = { ...seinPoint, items: [{ ...seinPoint.items[0], id: 'brot' }] };

		const { errors, content } = validateContent([
			{ path: 'a1/words/food.json', data: food },
			{ path: 'a1/grammar/sein-present.json', data: point }
		]);

		expect(errors).toHaveLength(1);
		expect(errors[0]).toMatchObject({ file: 'a1/grammar/sein-present.json', path: 'items.0.id' });
		expect(errors[0]?.message).toContain('a1/words/food.json');
		expect(content.grammar).toEqual([]);
	});

	it('rejects an id repeated inside one file', () => {
		const twin = { ...seinPoint.items[0], id: 'sein-present' };

		const { errors } = validateContent([
			{ path: 'a1/grammar/sein-present.json', data: { ...seinPoint, items: [twin] } }
		]);

		expect(errors).toHaveLength(1);
		expect(errors[0]).toMatchObject({ path: 'items.0.id' });
	});
});

describe('choice items', () => {
	const choiceItem = { ...seinPoint.items[0], type: 'choice', distractors: ['ist', 'seid'] };

	function validateItem(item: unknown) {
		return validateContent([
			{ path: 'a1/grammar/sein-present.json', data: { ...seinPoint, items: [item] } }
		]);
	}

	it('accepts a choice item with distractors', () => {
		expect(validateItem(choiceItem).errors).toEqual([]);
	});

	it('rejects a choice item with no distractors', () => {
		const { errors } = validateItem({ ...seinPoint.items[0], type: 'choice' });

		expect(errors).toHaveLength(1);
		expect(errors[0]).toMatchObject({ path: 'items.0.distractors' });
	});

	it('rejects a distractor that is an accepted answer', () => {
		const { errors } = validateItem({ ...choiceItem, distractors: ['ist', 'bin'] });

		expect(errors).toHaveLength(1);
		expect(errors[0]).toMatchObject({ path: 'items.0.distractors' });
	});

	it('rejects a distractor repeated among the distractors', () => {
		const { errors } = validateItem({ ...choiceItem, distractors: ['ist', 'ist'] });

		expect(errors).toHaveLength(1);
		expect(errors[0]).toMatchObject({ path: 'items.0.distractors' });
		expect(errors[0]?.message).toContain('"ist"');
	});

	it('rejects distractors on a typed item', () => {
		const { errors } = validateItem({ ...seinPoint.items[0], distractors: ['ist'] });

		expect(errors).toHaveLength(1);
		expect(errors[0]?.path).toBe('items.0');
		expect(errors[0]?.message).toContain('distractors');
	});
});

describe('noun on an item', () => {
	const busItem = {
		...seinPoint.items[0],
		sentence: 'Ich fahre mit ___ Bus.',
		accepted: ['dem'],
		noun: { word: 'Bus', gender: 'masculine' }
	};

	function validateItem(item: unknown) {
		return validateContent([
			{ path: 'a1/grammar/sein-present.json', data: { ...seinPoint, items: [item] } }
		]);
	}

	it('accepts a typed item with a noun', () => {
		expect(validateItem(busItem).errors).toEqual([]);
	});

	it.each([
		['a word missing from the sentence', { word: 'Tisch', gender: 'masculine' }, busItem.sentence],
		[
			'a word that is only part of a longer one',
			{ word: 'Kind', gender: 'neuter' },
			'Mit ___ Kindern.'
		]
	])('rejects %s', (_name, noun, sentence) => {
		const { errors } = validateItem({ ...busItem, noun, sentence });

		expect(errors).toHaveLength(1);
		expect(errors[0]).toMatchObject({ path: 'items.0.noun.word' });
	});

	it('rejects a missing noun word on a choice item too', () => {
		const choice = { ...busItem, type: 'choice', distractors: ['der'] };

		const { errors } = validateItem({ ...choice, noun: { word: 'Tisch', gender: 'masculine' } });

		expect(errors).toHaveLength(1);
		expect(errors[0]).toMatchObject({ path: 'items.0.noun.word' });
	});

	it('accepts a noun on a choice item', () => {
		const choice = { ...busItem, type: 'choice', distractors: ['der'] };

		expect(validateItem(choice).errors).toEqual([]);
	});

	it('rejects a gender that is not one of the four (guard)', () => {
		const { errors } = validateItem({ ...busItem, noun: { word: 'Bus', gender: 'common' } });

		expect(errors).toHaveLength(1);
		expect(errors[0]).toMatchObject({ path: 'items.0.noun.gender' });
	});

	it('rejects an unknown key inside the noun (guard)', () => {
		const { errors } = validateItem({
			...busItem,
			noun: { word: 'Bus', gender: 'masculine', x: 1 }
		});

		expect(errors).toHaveLength(1);
		expect(errors[0]?.path).toBe('items.0.noun');
	});

	it('finds a word that has an umlaut', () => {
		const sentence = 'Das ist ___ Mädchen.';

		const { errors } = validateItem({
			...busItem,
			sentence,
			noun: { word: 'Mädchen', gender: 'neuter' }
		});

		expect(errors).toEqual([]);
	});
});

describe('gap marker', () => {
	it.each([
		['no gap', 'Ich bin müde.'],
		['two gaps', 'Ich ___ ___ müde.']
	])('rejects a sentence with %s', (_name, sentence) => {
		const item = { ...seinPoint.items[0], sentence };

		const { errors } = validateContent([
			{ path: 'a1/grammar/sein-present.json', data: { ...seinPoint, items: [item] } }
		]);

		expect(errors).toHaveLength(1);
		expect(errors[0]).toMatchObject({ path: 'items.0.sentence' });
	});
});

describe('word files', () => {
	it('accepts a good word file', () => {
		const { errors, content } = validateContent([{ path: 'a1/words/food.json', data: food }]);

		expect(errors).toEqual([]);
		expect(content.decks).toHaveLength(1);
		expect(content.decks[0]?.words).toHaveLength(1);
	});

	it('rejects an empty title', () => {
		const { errors } = validateContent([
			{ path: 'a1/words/food.json', data: { ...food, title: '' } }
		]);

		expect(errors).toHaveLength(1);
		expect(errors[0]).toMatchObject({ file: 'a1/words/food.json', path: 'title' });
	});

	it('rejects a word file with no level', () => {
		const noLevel = { topic: food.topic, words: food.words };

		const { errors } = validateContent([{ path: 'a1/words/food.json', data: noLevel }]);

		expect(errors).toHaveLength(1);
		expect(errors[0]).toMatchObject({ file: 'a1/words/food.json', path: 'level' });
	});

	it('rejects a gloss repeated in a deck, naming the first word', () => {
		const twin = { ...food.words[0], id: 'brot-2', lemma: 'Laib' };

		const { errors } = validateContent([
			{ path: 'a1/words/food.json', data: { ...food, words: [food.words[0], twin] } }
		]);

		expect(errors).toHaveLength(1);
		expect(errors[0]).toMatchObject({ file: 'a1/words/food.json', path: 'words.1.gloss' });
		expect(errors[0]?.message).toContain('words.0');
	});

	it('treats glosses differing only in case as the same', () => {
		const twin = { ...food.words[0], id: 'brot-2', lemma: 'Laib', gloss: 'BREAD' };

		const { errors } = validateContent([
			{ path: 'a1/words/food.json', data: { ...food, words: [food.words[0], twin] } }
		]);

		expect(errors).toHaveLength(1);
		expect(errors[0]).toMatchObject({ path: 'words.1.gloss' });
	});

	it('accepts the same gloss in different decks', () => {
		const loaf = { ...food.words[0], id: 'laib', lemma: 'Laib' };

		const { errors } = validateContent([
			{ path: 'a1/words/food.json', data: food },
			{ path: 'a1/words/drinks.json', data: { ...food, topic: 'drinks', words: [loaf] } }
		]);

		expect(errors).toEqual([]);
	});

	it('accepts a word with alternative answers', () => {
		const team = {
			...food.words[0],
			id: 'mannschaft',
			lemma: 'Mannschaft',
			article: 'die',
			gloss: 'team',
			alternatives: ['das Team']
		};

		const { errors } = validateContent([
			{ path: 'a1/words/food.json', data: { ...food, words: [team] } }
		]);

		expect(errors).toEqual([]);
	});

	describe('alternative answers', () => {
		const team = {
			...food.words[0],
			id: 'mannschaft',
			lemma: 'Mannschaft',
			article: 'die',
			gloss: 'team'
		};

		function errorsFor(alternatives: string[]) {
			const word = { ...team, alternatives };
			return validateContent([{ path: 'a1/words/food.json', data: { ...food, words: [word] } }])
				.errors;
		}

		it.each([
			['an empty alternative', ['']],
			['a blank alternative', ['das']],
			['two alternatives equal without the article', ['das Team', 'der Team']],
			['an alternative equal to the lemma', ['die Mannschaft']],
			['the same alternative twice', ['der Team', 'der Team']],
			['das beside die', ['die Team', 'das Team']],
			['the lemma under das', ['das Mannschaft']]
		])('rejects %s', (_name, alternatives) => {
			const errors = errorsFor(alternatives);

			expect(errors).toHaveLength(1);
			expect(errors[0]).toMatchObject({ path: expect.stringMatching(/^words\.0\.alternatives/) });
		});

		it.each([
			['the lemma under die when it is der', 'der', 'Vorgesetzte', ['die Vorgesetzte']],
			['a der and die pair', 'der', 'Arbeitnehmer', ['der Angestellte', 'die Angestellte']]
		])('accepts %s', (_name, article, lemma, alternatives) => {
			const word = { ...team, article, lemma, alternatives };

			const { errors } = validateContent([
				{ path: 'a1/words/food.json', data: { ...food, words: [word] } }
			]);

			expect(errors).toEqual([]);
		});
	});

	describe('alternative answers and articles', () => {
		const base = { ...food.words[0], id: 'mannschaft', lemma: 'Mannschaft', gloss: 'team' };

		function errorsFor(word: object) {
			return validateContent([
				{ path: 'a1/words/food.json', data: { ...food, words: [{ ...base, ...word }] } }
			]).errors;
		}

		it.each([
			['a word with an article needs the article on an alternative', { article: 'die' }, 'Team'],
			['the article prefix is case-sensitive', { article: 'die' }, 'Das Team'],
			[
				'a plural-only word with an article needs the article on an alternative',
				{ pos: 'other', article: 'die' },
				'Team'
			],
			[
				'a word without an article may not use an article prefix',
				{ pos: 'other', article: undefined },
				'das Team'
			]
		])('%s', (_name, word, alternative) => {
			const errors = errorsFor({ ...word, alternatives: [alternative] });

			expect(errors).toHaveLength(1);
			expect(errors[0]).toMatchObject({ path: 'words.0.alternatives.0' });
		});

		it('accepts a bare alternative for a word without an article', () => {
			const word = { pos: 'other', article: undefined, alternatives: ['Team'] };

			expect(errorsFor(word)).toEqual([]);
		});
	});

	it('rejects an alternative equal to another word in the deck', () => {
		const adverb = (id: string, lemma: string, alternatives?: string[]) => ({
			id,
			lemma,
			pos: 'adverb',
			gloss: id,
			alternatives,
			example: { de: 'Ja.', en: 'Yes.' },
			reviewed: false
		});
		const words = [adverb('deshalb', 'deshalb', ['darum']), adverb('darum', 'darum')];

		const { errors } = validateContent([{ path: 'a1/words/food.json', data: { ...food, words } }]);

		expect(errors).toHaveLength(1);
		expect(errors[0]).toMatchObject({ path: 'words.0.alternatives.0' });
		expect(errors[0]?.message).toContain('words.1');
	});

	it('rejects a noun without an article', () => {
		const noun = { ...food.words[0], article: undefined };

		const { errors } = validateContent([
			{ path: 'a1/words/food.json', data: { ...food, words: [noun] } }
		]);

		expect(errors).toHaveLength(1);
		expect(errors[0]).toMatchObject({ path: 'words.0.article' });
	});

	it('accepts a verb without an article', () => {
		const verb = {
			id: 'essen',
			lemma: 'essen',
			pos: 'verb',
			gloss: 'to eat',
			example: { de: 'Wir essen Brot.', en: 'We eat bread.' },
			reviewed: false
		};

		const { errors } = validateContent([
			{ path: 'a1/words/food.json', data: { ...food, words: [verb] } }
		]);

		expect(errors).toEqual([]);
	});
});

describe('order result', () => {
	it('returns the order from levels.json, empty when the key is absent', () => {
		const order = { A1: { decks: ['food'] } };

		expect(validateContent([{ path: 'levels.json', data: { released: [], order } }]).order).toEqual(
			order
		);
		expect(validateContent([{ path: 'levels.json', data: { released: [] } }]).order).toEqual({});
	});

	it('is undefined when levels.json is missing or invalid', () => {
		expect(validateContent([]).order).toBeUndefined();
		expect(
			validateContent([{ path: 'levels.json', data: { released: 'no' } }]).order
		).toBeUndefined();
	});
});

describe('glossary files', () => {
	const entry = { form: 'ist', base: 'sein', meaning: 'is', reviewed: true };
	const file = (entries: unknown[], level = 'A1', path = 'a1/glossary.json') => ({
		path,
		data: { level, entries }
	});

	it('land in content', () => {
		const { errors, content } = validateContent([file([entry])]);

		expect(errors).toEqual([]);
		expect(content.glossary).toEqual([entry]);
	});

	it('leave content without a glossary key when there are none', () => {
		expect(validateContent([]).content).not.toHaveProperty('glossary');
	});

	it('must have the level of their directory', () => {
		const { errors } = validateContent([file([entry], 'A2')]);

		expect(errors).toMatchObject([{ file: 'a1/glossary.json', path: 'level' }]);
	});

	it.each(['Ist', 'zu hause', 'ist.'])('reject the form "%s"', (form) => {
		const { errors } = validateContent([file([{ ...entry, form }])]);

		expect(errors).toMatchObject([{ path: 'entries.0.form' }]);
	});

	it('reject a form that another glossary already has', () => {
		const { errors, content } = validateContent([
			file([entry]),
			file([{ ...entry, meaning: 'exists' }], 'A2', 'a2/glossary.json')
		]);

		expect(errors).toMatchObject([{ file: 'a2/glossary.json', path: 'entries.0.form' }]);
		expect(content.glossary).toEqual([entry]);
	});

	it('may hold unreviewed entries in a released level', () => {
		const { errors } = validateContent([
			{ path: 'levels.json', data: { released: ['A1'] } },
			file([{ ...entry, reviewed: false }])
		]);

		expect(errors).toEqual([]);
	});
});

const orderItem = {
	id: 'sein-present-order',
	type: 'order',
	translation: 'Today I am tired.',
	tiles: ['müde', 'ich', 'heute', 'bin'],
	accepted: ['Heute bin ich müde.', 'Ich bin heute müde.'],
	reviewed: false
};

describe('order items', () => {
	const validateItem = (item: unknown) =>
		validateContent([
			{ path: 'a1/grammar/sein-present.json', data: { ...seinPoint, items: [item] } }
		]);

	it('accepts a sentence given as tiles', () => {
		expect(validateItem(orderItem).errors).toEqual([]);
	});

	it.each([
		['a gap sentence', { sentence: 'Ich ___ müde.' }],
		['a noun', { noun: { word: 'Bus', gender: 'masculine' } }]
	])('rejects %s', (_name, extra) => {
		expect(validateItem({ ...orderItem, ...extra }).errors[0]?.path).toBe('items.0');
	});

	it('rejects an accepted sentence the tiles cannot build', () => {
		const accepted = ['Ich bin heute müde.', 'Ich bin heute sehr müde.'];

		const { errors } = validateItem({ ...orderItem, accepted });

		expect(errors.map((e) => e.path)).toEqual(['items.0.accepted.1']);
	});

	it('rejects tiles listed in an accepted order', () => {
		const { errors } = validateItem({ ...orderItem, tiles: ['ich', 'bin', 'heute', 'müde'] });

		expect(errors.map((e) => e.path)).toEqual(['items.0.tiles']);
	});

	it.each(['müde.', 'müde,', 'müde?'])('rejects the tile "%s"', (tile) => {
		const { errors } = validateItem({ ...orderItem, tiles: [tile, 'ich', 'heute', 'bin'] });

		expect(errors.map((e) => e.path)).toContain('items.0.tiles.0');
	});

	it('rejects a single tile', () => {
		const { errors } = validateItem({ ...orderItem, tiles: ['müde'] });

		expect(errors.map((e) => e.path)).toContain('items.0.tiles');
	});
});

describe('verb forms', () => {
	const forms = {
		present: ['geht'],
		past: ['ging'],
		perfect: ['ist gegangen'],
		reviewed: false
	};
	const gehen = {
		id: 'gehen',
		lemma: 'gehen',
		pos: 'verb',
		gloss: 'to go',
		example: { de: 'Ich gehe.', en: 'I go.' },
		reviewed: true,
		forms
	};
	const validateWord = (word: object) =>
		validateContent([{ path: 'a1/words/food.json', data: { ...food, words: [word] } }]);

	it('accepts a verb with forms', () => {
		const { errors, content } = validateWord(gehen);

		expect(errors).toEqual([]);
		expect(content.decks[0]?.words[0]).toMatchObject({ forms });
	});

	it('allows unreviewed forms in a released level', () => {
		const { errors } = validateContent([
			{ path: 'levels.json', data: { released: ['A1'] } },
			{ path: 'a1/words/food.json', data: { ...food, words: [gehen] } }
		]);

		expect(errors).toEqual([]);
	});

	it.each([
		['on a word that is not a verb', { ...gehen, pos: 'other' }, 'words.0.forms'],
		['with an empty list', { ...gehen, forms: { ...forms, past: [] } }, 'words.0.forms.past'],
		[
			'with a perfect that names no auxiliary',
			{ ...gehen, forms: { ...forms, perfect: ['ist gegangen', 'gegangen'] } },
			'words.0.forms.perfect.1'
		]
	])('rejects forms %s', (_label, word, path) => {
		expect(validateWord(word).errors).toMatchObject([{ path }]);
	});

	it.each([
		['present', 'er geht'],
		['past', 'Sie ging']
	])('rejects a %s form written with its pronoun', (tense, spelling) => {
		const word = { ...gehen, forms: { ...forms, [tense]: [spelling] } };

		expect(validateWord(word).errors).toMatchObject([{ path: `words.0.forms.${tense}.0` }]);
	});

	it('accepts reflexive forms and a perfect with es after the auxiliary', () => {
		const word = {
			...gehen,
			forms: {
				...forms,
				present: ['freut sich'],
				perfect: ['hat sich gefreut', 'hat es geschafft']
			}
		};

		expect(validateWord(word).errors).toEqual([]);
	});
});

describe('an article in a noun', () => {
	const bread = food.words[0]!;
	const validate = (word: object) =>
		validateContent([{ path: 'a1/words/food.json', data: { ...food, words: [word] } }]);

	it.each([
		['lemma', 'das Brot'],
		['lemma', 'Das Brot'],
		['plural', 'die Brote'],
		['plural', 'Die Brote']
	])('rejects the %s "%s"', (field, value) => {
		const { errors } = validate({ ...bread, [field]: value });

		expect(errors).toMatchObject([{ path: `words.0.${field}` }]);
	});

	it('accepts an article inside a phrase that has none of its own', () => {
		const phrase = {
			id: 'die-verantwortung-uebernehmen',
			lemma: 'die Verantwortung übernehmen',
			pos: 'phrase',
			gloss: 'to take responsibility',
			example: bread.example,
			reviewed: false
		};

		expect(validate(phrase).errors).toEqual([]);
	});
});

describe('tidy text', () => {
	const LINE = 'text is trimmed, with single spaces, NFC and no invisible characters';
	const PARAGRAPHS = 'an explanation is trimmed, NFC and has no invisible characters';

	const bread = food.words[0]!;
	const verb = {
		id: 'gehen',
		lemma: 'gehen',
		pos: 'verb',
		gloss: 'to go',
		example: { de: 'Ich gehe.', en: 'I go.' },
		forms: { present: ['geht'], past: ['ging'], perfect: ['ist gegangen'], reviewed: false },
		reviewed: false
	};
	const typed = seinPoint.items[0];
	const choice = { ...typed, type: 'choice', distractors: ['ist'] };
	const order = {
		id: 'sein-order',
		type: 'order',
		translation: 'I am tired.',
		tiles: ['müde', 'ich', 'bin'],
		accepted: ['Ich bin müde'],
		reviewed: false
	};
	const entry = { form: 'brote', base: 'Brot', meaning: 'bread', reviewed: false };

	const inWord = (word: object) => ({
		path: 'a1/words/food.json',
		data: { ...food, words: [word] }
	});
	const inPoint = (fields: object) => ({
		path: 'a1/grammar/sein-present.json',
		data: { ...seinPoint, ...fields }
	});
	const inItem = (item: object) => inPoint({ items: [item] });
	const inGlossary = (fields: object) => ({
		path: 'a1/glossary.json',
		data: { level: 'A1', entries: [{ ...entry, ...fields }] }
	});

	it.each([
		['lemma', 'words.0.lemma', inWord({ ...bread, lemma: ' Brot' })],
		['plural', 'words.0.plural', inWord({ ...bread, plural: 'Brote ' })],
		['gloss', 'words.0.gloss', inWord({ ...bread, gloss: 'brown  bread' })],
		['alternative', 'words.0.alternatives.0', inWord({ ...bread, alternatives: ['das Laib '] })],
		[
			'German example',
			'words.0.example.de',
			inWord({ ...bread, example: { de: 'Ich esse Bro\u00adt.', en: 'I eat bread.' } })
		],
		[
			'English example',
			'words.0.example.en',
			inWord({ ...bread, example: { de: 'Ich esse Brot.', en: ' I eat bread.' } })
		],
		[
			'present form',
			'words.0.forms.present.0',
			inWord({ ...verb, forms: { ...verb.forms, present: ['geht '] } })
		],
		[
			'past form',
			'words.0.forms.past.0',
			inWord({ ...verb, forms: { ...verb.forms, past: [' ging'] } })
		],
		[
			'perfect form',
			'words.0.forms.perfect.0',
			inWord({ ...verb, forms: { ...verb.forms, perfect: ['ist gegangen '] } })
		],
		['sentence', 'items.0.sentence', inItem({ ...typed, sentence: 'Ich  ___ müde.' })],
		['translation', 'items.0.translation', inItem({ ...typed, translation: 'I am tired. ' })],
		['accepted answer', 'items.0.accepted.0', inItem({ ...typed, accepted: ['bin '] })],
		['distractor', 'items.0.distractors.0', inItem({ ...choice, distractors: ['ist '] })],
		['tile', 'items.0.tiles.0', inItem({ ...order, tiles: ['mu\u0308de', 'ich', 'bin'] })],
		[
			'noun word',
			'items.0.noun.word',
			inItem({
				...typed,
				sentence: 'Das Mädchen ___ müde.',
				noun: { word: 'Ma\u0308dchen', gender: 'neuter' }
			})
		],
		['point title', 'title', inPoint({ title: 'sein in the present\u200b tense' })],
		['glossary base', 'entries.0.base', inGlossary({ base: 'Brot ' })],
		['glossary meaning', 'entries.0.meaning', inGlossary({ meaning: ' bread' })]
	])('rejects an untidy %s', (_name, path, file) => {
		const { errors } = validateContent([file]);

		expect(errors).toContainEqual(expect.objectContaining({ path, message: LINE }));
	});

	it.each([
		['outer space', 'sein is irregular.\n'],
		['a decomposed umlaut', 'Sei mu\u0308de.']
	])('rejects an explanation with %s', (_name, explanation) => {
		const { errors } = validateContent([inPoint({ explanation })]);

		expect(errors).toContainEqual(
			expect.objectContaining({ path: 'explanation', message: PARAGRAPHS })
		);
	});

	it('accepts an explanation of several paragraphs', () => {
		const explanation = 'sein is irregular.\n\nich bin, du bist.';

		expect(validateContent([inPoint({ explanation })]).errors).toEqual([]);
	});
});
