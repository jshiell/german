import { deckTitle } from '#lib/flashcards/decks.ts';
import { ARTICLE_PREFIX } from '#lib/content/bare-form.ts';
import type { Content, GlossaryEntry, GrammarPoint, Word } from '#lib/content/schema.ts';
import { stripMarks } from '#lib/grammar/explanation.ts';
import { LEVELS, type Level } from '#lib/levels.ts';
import { plural } from '#lib/plural.ts';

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
	/** Too little has been typed to search. */
	short: boolean;
	words: Matches<WordHit>;
	points: Matches<GrammarPoint>;
	/** The glossary entry for exactly the form typed. */
	definition?: GlossaryEntry;
}

const MIN_LENGTH = 2;
const MAX_WORDS = 20;
const MAX_POINTS = 10;

function matches<T>(items: T[], max: number): Matches<T> {
	return { items: items.slice(0, max), total: items.length };
}

/** What the page says about the results, read out as they change. */
export function statusText({ short, words, points, definition }: SearchResults): string {
	if (short) return '';
	const counts = [
		{ ...words, noun: 'word' },
		{ ...points, noun: 'grammar point' },
		{ ...matches(definition ? [definition] : [], 1), noun: 'definition' }
	].filter((count) => count.total > 0);
	if (counts.length === 0) return 'No matches';
	const capped = (count: (typeof counts)[number]) => count.total > count.items.length;
	const anyCapped = counts.some(capped);
	const sentences = counts.map((count) => {
		const named = plural(count.total, count.noun);
		if (capped(count)) return `Showing ${count.items.length} of ${named}. Type more to narrow.`;
		return anyCapped ? `${named}.` : named;
	});
	return sentences.join(anyCapped ? ' ' : ', ');
}

const lower = (text: string) => text.normalize('NFC').toLowerCase();

/**
 * The two ways a text may be typed without a German keyboard: umlauts and accents dropped
 * ("mude"), or umlauts spelled out ("muede"). Both write ß as "ss".
 */
function folds(text: string): [string, string] {
	const plain = lower(text).replaceAll('ß', 'ss');
	const stripped = plain.normalize('NFD').replace(/\p{M}/gu, '');
	const spelled = plain.replaceAll('ä', 'ae').replaceAll('ö', 'oe').replaceAll('ü', 'ue');
	return [stripped, spelled];
}

/** The text without an article or "to" in front of it, unless that is all there is. */
function withoutLead(text: string): string {
	return text.replace(/^(der|die|das|to|the) (?=.)/i, '');
}

/** Each meaning in a gloss, without its bracketed notes and leading "to" or "the". */
function meanings(gloss: string): string[] {
	return gloss
		.replace(/\([^()]*\)/g, '')
		.split(/[,;/]/)
		.map((meaning) => meaning.trim().replace(/^(to|the) /, ''))
		.filter((meaning) => meaning !== '');
}

/** The German a word can be looked up by, none of it with an article. */
function germanTerms({ lemma, plural, forms, alternatives = [] }: Word): string[] {
	const perfect = forms?.perfect ?? [];
	return [
		lemma,
		// A lemma may be a phrase that starts with one, as the query is compared without it.
		withoutLead(lemma),
		...(lemma.startsWith('sich ') ? [lemma.slice('sich '.length)] : []),
		...(plural ? [plural] : []),
		...(forms ? [...forms.present, ...forms.past] : []),
		...perfect,
		...perfect.map((form) => form.replace(/^(hat|ist) /, '')),
		...alternatives.map((alternative) => alternative.replace(ARTICLE_PREFIX, ''))
	];
}

const LETTER = /[\p{L}\p{N}]/u;

/** Whether some word of the text starts with the query. */
function startsAWord(text: string, query: string): boolean {
	for (let at = text.indexOf(query); at !== -1; at = text.indexOf(query, at + 1)) {
		if (!LETTER.test(text[at - 1] ?? '')) return true;
	}
	return false;
}

/** How well a term matches, lower being better: all of it, the start of a word, any part. */
function rank(term: string, query: string): number {
	if (term === query) return 0;
	if (startsAWord(term, query)) return 1;
	return term.includes(query) ? 2 : Infinity;
}

interface Text {
	typed: string;
	folded: string[];
}

const text = (value: string): Text => ({ typed: lower(value), folded: folds(value) });

/** The rank of a term, with a match on the accents as typed ahead of a folded one of that rank. */
function score(term: Text, query: Text): number {
	const folded = Math.min(
		...term.folded.flatMap((value) => query.folded.map((part) => rank(value, part)))
	);
	return Math.min(rank(term.typed, query.typed) * 2, folded * 2 + 1);
}

const bestScore = (terms: Text[], query: Text) =>
	Math.min(...terms.map((term) => score(term, query)));

const byLevel = (a: { level: Level }, b: { level: Level }) =>
	LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level);

/** Where a grammar point matches: its title (a word start first), then its explanation. */
function pointScore(title: Text, explanation: Text, query: Text): number {
	const inTitle = Math.floor(score(title, query) / 2);
	if (inTitle < Infinity) return inTitle === 2 ? 1 : 0;
	return Math.floor(score(explanation, query) / 2) <= 1 ? 2 : Infinity;
}

/** Looks words up across every level of the content given. */
export function createSearch(content: Content): (query: string) => SearchResults {
	const words = content.decks.flatMap((deck) =>
		deck.words.map((word) => ({
			hit: { word, level: deck.level, topic: deckTitle(deck) },
			german: germanTerms(word).map(text),
			meaning: meanings(word.gloss).map(text)
		}))
	);
	const points = content.grammar.map((point) => ({
		point,
		title: text(point.title),
		explanation: text(stripMarks(point.explanation))
	}));

	const glossary = new Map(content.glossary?.map((entry) => [lower(entry.form), entry]));

	return (query) => {
		const bare = withoutLead(query.trim().replace(/\s+/g, ' '));
		if (bare.length < MIN_LENGTH) {
			return { short: true, words: matches([], 0), points: matches([], 0) };
		}
		const wanted = text(bare);
		// A query that starts with "the" or "to" is English, so it has no German word to prefer.
		const english = /^(the|to)\s/i.test(query.trim());
		const found = words
			.map(({ hit, german, meaning }) => {
				const inGerman = bestScore(german, wanted);
				const best = Math.min(inGerman, bestScore(meaning, wanted));
				return { hit, score: best, byMeaning: !english && inGerman > best };
			})
			.filter((match) => match.score < Infinity)
			// At an equal score, a match on the German word comes before one on its meaning.
			.sort(
				(a, b) =>
					a.score - b.score || Number(a.byMeaning) - Number(b.byMeaning) || byLevel(a.hit, b.hit)
			)
			.map((match) => match.hit);
		const foundPoints = points
			.map(({ point, title, explanation }) => ({
				point,
				score: pointScore(title, explanation, wanted)
			}))
			.filter((match) => match.score < Infinity)
			.sort((a, b) => a.score - b.score || byLevel(a.point, b.point))
			.map((match) => match.point);
		return {
			short: false,
			words: matches(found, MAX_WORDS),
			points: matches(foundPoints, MAX_POINTS),
			definition: glossary.get(lower(query.trim()))
		};
	};
}
