import { z } from 'zod';
import { ARTICLES } from '#lib/articles.ts';
import { ARTICLE_PREFIX, bareForm, LEADING_PRONOUN } from '#lib/content/bare-form.ts';
import { canBuild, normaliseOrder } from '#lib/grammar/order.ts';
import { LEVELS, type Level } from '#lib/levels.ts';
import { normaliseAnswer } from '#lib/marking/mark.ts';

export const LevelSchema = z.enum(LEVELS);

export const GAP_MARKER = '___';

const id = z
	.string()
	.regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'an id is lowercase words joined by hyphens');

/** Characters that cannot be seen or typed, such as a soft hyphen or a zero-width space. */
const INVISIBLE = /\p{Cf}/u;

/** One line as marking compares it, so nothing in it is beyond what a learner can type. */
const tidy = z.string().refine((s) => s === normaliseAnswer(s) && !INVISIBLE.test(s), {
	message: 'text is trimmed, with single spaces, NFC and no invisible characters'
});
const line = tidy.min(1);

const paragraphs = z
	.string()
	.min(1)
	.refine((s) => s === s.trim().normalize('NFC') && !INVISIBLE.test(s), {
		message: 'an explanation is trimmed, NFC and has no invisible characters'
	});

const bareSpellings = z
	.array(line.refine((s) => !LEADING_PRONOUN.test(s), { message: 'a form has no er, sie or es' }))
	.min(1);

/** A verb's er/sie/es forms. Each lists the accepted spellings, the first one shown. */
const VerbFormsSchema = z.strictObject({
	present: bareSpellings,
	past: bareSpellings,
	perfect: z.array(tidy.regex(/^(hat|ist) \S/, 'a perfect starts with hat or ist')).min(1),
	/** An unreviewed set is left out of a build; the word stays. */
	reviewed: z.boolean()
});

function isDerDiePair(first: string | undefined, second: string | undefined): boolean {
	return (first === 'der' && second === 'die') || (first === 'die' && second === 'der');
}

export const WordSchema = z
	.strictObject({
		id,
		lemma: line,
		pos: z.enum(['noun', 'verb', 'adjective', 'adverb', 'phrase', 'other']),
		article: z.enum(ARTICLES).optional(),
		plural: line.optional(),
		gloss: line,
		alternatives: z.array(tidy).optional(),
		example: z.strictObject({ de: line, en: line }),
		reviewed: z.boolean(),
		forms: VerbFormsSchema.optional()
	})
	.refine((word) => word.forms === undefined || word.pos === 'verb', {
		path: ['forms'],
		message: 'only a verb has forms'
	})
	.refine((word) => word.pos !== 'noun' || word.article !== undefined, {
		path: ['article'],
		message: 'a noun needs an article'
	})
	.superRefine((word, ctx) => {
		const hasArticle = word.article !== undefined;
		// The app adds the article itself, so one written here is shown twice.
		for (const field of ['lemma', 'plural'] as const) {
			if (hasArticle && ARTICLE_PREFIX.test(word[field]?.toLowerCase() ?? '')) {
				ctx.addIssue({
					code: 'custom',
					path: [field],
					message: `a ${field} is written without der, die or das`
				});
			}
		}
		// One noun for a man and for a woman differs only as der and die, so both may be listed.
		const seen = new Map([[bareForm(word.lemma, false), [word.article as string | undefined]]]);
		word.alternatives?.forEach((alternative, i) => {
			const bare = bareForm(alternative, hasArticle);
			const article = ARTICLE_PREFIX.exec(alternative.trim())?.[1];
			const prefixed = article !== undefined;
			const problem =
				bare === ''
					? 'an alternative may not be empty'
					: hasArticle && !prefixed
						? 'an alternative of a word with an article starts with der, die or das'
						: !hasArticle && prefixed
							? 'a word without an article may not use an article prefix'
							: seen.get(bare)?.some((other) => !isDerDiePair(other, article))
								? 'an alternative repeats the lemma or another alternative'
								: undefined;
			seen.set(bare, [...(seen.get(bare) ?? []), article]);
			if (problem) ctx.addIssue({ code: 'custom', path: ['alternatives', i], message: problem });
		});
	});

export const WordFileSchema = z
	.strictObject({
		level: LevelSchema,
		topic: z.string().min(1),
		title: line.optional(),
		words: z.array(WordSchema).min(1)
	})
	.superRefine((deck, ctx) => {
		const indexByLemma = new Map<string, number>();
		deck.words.forEach((word, i) => indexByLemma.set(bareForm(word.lemma, false), i));
		deck.words.forEach((word, i) => {
			word.alternatives?.forEach((alternative, j) => {
				const other = indexByLemma.get(bareForm(alternative, word.article !== undefined));
				if (other === undefined || other === i) return;
				ctx.addIssue({
					code: 'custom',
					path: ['words', i, 'alternatives', j],
					message: `alternative "${alternative}" is the lemma of words.${other}`
				});
			});
		});
		const firstIndexByGloss = new Map<string, number>();
		deck.words.forEach((word, i) => {
			const key = word.gloss.toLowerCase();
			const first = firstIndexByGloss.get(key);
			if (first === undefined) {
				firstIndexByGloss.set(key, i);
				return;
			}
			ctx.addIssue({
				code: 'custom',
				path: ['words', i, 'gloss'],
				message: `gloss "${word.gloss}" is already used by words.${first}`
			});
		});
	});

export const GENDERS = ['masculine', 'feminine', 'neuter', 'plural'] as const;

const NounSchema = z.strictObject({ word: line, gender: z.enum(GENDERS) });

const itemFields = {
	id,
	translation: line,
	accepted: z.array(line).min(1),
	reviewed: z.boolean()
};

/** An item asked as one sentence with a gap. */
const gapFields = {
	...itemFields,
	sentence: tidy.refine((s) => s.split(GAP_MARKER).length === 2, {
		message: `a sentence needs exactly one ${GAP_MARKER}`
	}),
	noun: NounSchema.optional()
};

const nounInSentence = (item: { sentence: string; noun?: { word: string } | undefined }) =>
	item.noun === undefined ||
	(item.sentence.normalize('NFC').match(/\p{L}+/gu) ?? ([] as string[])).includes(
		item.noun.word.normalize('NFC')
	);

const nounRule = {
	path: ['noun', 'word'],
	message: 'the noun word must be a whole word of the sentence'
};

export const GrammarItemSchema = z.discriminatedUnion('type', [
	z.strictObject({ ...gapFields, type: z.literal('typed') }).refine(nounInSentence, nounRule),
	z
		.strictObject({
			...gapFields,
			type: z.literal('choice'),
			distractors: z.array(line).min(1)
		})
		.refine(nounInSentence, nounRule)
		.refine((item) => !item.distractors.some((d) => item.accepted.includes(d)), {
			path: ['distractors'],
			message: 'a distractor may not be an accepted answer'
		})
		.superRefine((item, ctx) => {
			const seen = new Set<string>();
			for (const distractor of item.distractors) {
				if (seen.has(distractor)) {
					ctx.addIssue({
						code: 'custom',
						path: ['distractors'],
						message: `a distractor repeats "${distractor}"`
					});
				}
				seen.add(distractor);
			}
		}),
	z
		.strictObject({
			...itemFields,
			type: z.literal('order'),
			/** Shown in this order, so they are written already shuffled. */
			tiles: z.array(line.regex(/^[^.,;:!?]+$/, 'a tile holds no punctuation')).min(2)
		})
		.superRefine((item, ctx) => {
			item.accepted.forEach((sentence, i) => {
				if (canBuild(sentence, item.tiles)) return;
				ctx.addIssue({
					code: 'custom',
					path: ['accepted', i],
					message: `the tiles cannot build "${sentence}"`
				});
			});
			const shown = normaliseOrder(item.tiles.join(' '));
			if (item.accepted.some((sentence) => normaliseOrder(sentence) === shown)) {
				ctx.addIssue({
					code: 'custom',
					path: ['tiles'],
					message: 'the tiles are listed in an accepted order; shuffle them'
				});
			}
		})
]);

export const GrammarPointSchema = z.strictObject({
	// `/grammar/practice` is a route of its own, so it would hide a point with that id.
	id: id.refine((value) => value !== 'practice', {
		message: '"practice" is the mixed practice page, so a point may not use it'
	}),
	level: LevelSchema,
	title: line,
	explanation: paragraphs,
	reviewed: z.boolean(),
	items: z.array(GrammarItemSchema).min(1)
});

export const GlossaryEntrySchema = z.strictObject({
	/** The word as looked up: one word, lower-case. */
	form: z
		.string()
		.regex(/^\p{L}+(-\p{L}+)*$/u, 'a form is a single word')
		.refine((form) => form === form.normalize('NFC').toLocaleLowerCase('de'), {
			message: 'a form is lower-case and NFC'
		}),
	base: line.optional(),
	article: z.enum(ARTICLES).optional(),
	meaning: line,
	reviewed: z.boolean()
});

export const GlossaryFileSchema = z.strictObject({
	level: LevelSchema,
	entries: z.array(GlossaryEntrySchema).min(1)
});

const LevelOrderSchema = z.strictObject({
	decks: z.array(id).optional(),
	points: z.array(id).optional()
});

export const LevelsFileSchema = z.strictObject({
	released: z.array(LevelSchema),
	/** Levels whose every clickable word must have a definition. */
	glossed: z.array(LevelSchema).optional(),
	order: z.partialRecord(LevelSchema, LevelOrderSchema).optional()
});

export type ContentOrder = NonNullable<z.infer<typeof LevelsFileSchema>['order']>;

export type { Level };
export type Word = z.infer<typeof WordSchema>;
export type VerbForms = z.infer<typeof VerbFormsSchema>;
export type GrammarItem = z.infer<typeof GrammarItemSchema>;
export type GrammarPoint = z.infer<typeof GrammarPointSchema>;

export type GlossaryEntry = z.infer<typeof GlossaryEntrySchema>;

export type Deck = { level: Level; topic: string; title?: string; words: Word[] };

export type Content = {
	decks: Deck[];
	grammar: GrammarPoint[];
	/** Left out when there are no glossary files. */
	glossary?: GlossaryEntry[];
	released: Level[];
};

export type ContentError = { file: string; path: string; message: string };
