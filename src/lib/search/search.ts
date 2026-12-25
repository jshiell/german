import { ARTICLE_PREFIX } from '#lib/content/bare-form.ts';
import type { Content, GrammarPoint, Word } from '#lib/content/schema.ts';
import type { Level } from '#lib/levels.ts';

export interface WordHit {
	word: Word;
	level: Level;
	topic: string;
}

export interface Matches<T> {
	items: T[];
	total: number;
}

export interface SearchResults {
	words: Matches<WordHit>;
	points: Matches<GrammarPoint>;
}

function matches<T>(items: T[]): Matches<T> {
	return { items, total: items.length };
}

/**
 * The two ways a text may be typed without a German keyboard: umlauts and accents dropped
 * ("mude"), or umlauts spelled out ("muede"). Both write ß as "ss".
 */
function folds(text: string): [string, string] {
	const lower = text.normalize('NFC').toLowerCase().replaceAll('ß', 'ss');
	const stripped = lower.normalize('NFD').replace(/\p{M}/gu, '');
	const spelled = lower.replaceAll('ä', 'ae').replaceAll('ö', 'oe').replaceAll('ü', 'ue');
	return [stripped, spelled];
}

/** Each meaning in a gloss, without its bracketed notes and leading "to" or "the". */
function meanings(gloss: string): string[] {
	return gloss
		.replace(/\([^()]*\)/g, '')
		.split(/[,;/]/)
		.map((meaning) => meaning.trim().replace(/^(to|the) /, ''))
		.filter((meaning) => meaning !== '');
}

/** What a word can be looked up by, none of it with an article. */
function terms({ lemma, plural, forms, alternatives = [], gloss }: Word): string[] {
	const perfect = forms?.perfect ?? [];
	return [
		lemma,
		...(lemma.startsWith('sich ') ? [lemma.slice('sich '.length)] : []),
		...(plural ? [plural] : []),
		...(forms ? [...forms.present, ...forms.past] : []),
		...perfect,
		...perfect.map((form) => form.replace(/^(hat|ist) /, '')),
		...alternatives.map((alternative) => alternative.replace(ARTICLE_PREFIX, '')),
		...meanings(gloss)
	];
}

/** The query without an article or "to" in front of it, unless that is all there is. */
function bareQuery(query: string): string {
	const text = query.trim().replace(/\s+/g, ' ');
	return text.replace(/^(der|die|das|to|the) (?=.)/i, '');
}

/** Looks words up across every level of the content given. */
export function createSearch(content: Content): (query: string) => SearchResults {
	const words = content.decks.flatMap(({ level, topic, words }) =>
		words.map((word) => ({ hit: { word, level, topic }, terms: terms(word).map(folds) }))
	);

	return (query) => {
		const wanted = folds(bareQuery(query));
		const found = words
			.filter(({ terms }) =>
				terms.some((term) => term.some((folded) => wanted.some((part) => folded.includes(part))))
			)
			.map(({ hit }) => hit);
		return { words: matches(found), points: matches<GrammarPoint>([]) };
	};
}
