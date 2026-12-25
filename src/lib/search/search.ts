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

/** Looks words up across every level of the content given. */
export function createSearch(content: Content): (query: string) => SearchResults {
	const words = content.decks.flatMap(({ level, topic, words }) =>
		words.map((word) => ({ word, level, topic }))
	);

	return (query) => {
		const wanted = folds(query);
		const found = words.filter(({ word }) =>
			[word.lemma, word.gloss].some((term) =>
				folds(term).some((folded) => wanted.some((part) => folded.includes(part)))
			)
		);
		return { words: matches(found), points: matches<GrammarPoint>([]) };
	};
}
