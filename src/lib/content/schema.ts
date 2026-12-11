import { z } from 'zod';
import { LEVELS } from '#lib/levels.ts';

export const LevelSchema = z.enum(LEVELS);

const id = z.string().min(1);

export const WordSchema = z
	.strictObject({
		id,
		lemma: z.string().min(1),
		pos: z.enum(['noun', 'verb', 'adjective', 'adverb', 'phrase', 'other']),
		article: z.enum(['der', 'die', 'das']).optional(),
		plural: z.string().min(1).optional(),
		gloss: z.string().min(1),
		example: z.strictObject({ de: z.string().min(1), en: z.string().min(1) }),
		reviewed: z.boolean()
	})
	.refine((word) => word.pos !== 'noun' || word.article !== undefined, {
		path: ['article'],
		message: 'a noun needs an article'
	});

export const WordFileSchema = z.strictObject({
	level: LevelSchema,
	topic: z.string().min(1),
	words: z.array(WordSchema).min(1)
});

export const GrammarItemSchema = z.strictObject({
	id,
	type: z.literal('typed'),
	sentence: z.string().min(1),
	translation: z.string().min(1),
	accepted: z.array(z.string().min(1)).min(1),
	reviewed: z.boolean()
});

export const GrammarPointSchema = z.strictObject({
	id,
	level: LevelSchema,
	title: z.string().min(1),
	explanation: z.string().min(1),
	reviewed: z.boolean(),
	items: z.array(GrammarItemSchema).min(1)
});

export type Word = z.infer<typeof WordSchema>;
export type GrammarItem = z.infer<typeof GrammarItemSchema>;
export type GrammarPoint = z.infer<typeof GrammarPointSchema>;

export type Deck = { level: z.infer<typeof LevelSchema>; topic: string; words: Word[] };

export type Content = { decks: Deck[]; grammar: GrammarPoint[] };

export type ContentError = { file: string; path: string; message: string };
