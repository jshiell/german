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

/** Looks words up across every level of the content given. */
export function createSearch(content: Content): (query: string) => SearchResults {
	const words = content.decks.flatMap(({ level, topic, words }) =>
		words.map((word) => ({ word, level, topic }))
	);

	return (query) => {
		const wanted = query.toLowerCase();
		const found = words.filter(({ word }) =>
			[word.lemma, word.gloss].some((term) => term.toLowerCase().includes(wanted))
		);
		return { words: matches(found), points: matches<GrammarPoint>([]) };
	};
}
