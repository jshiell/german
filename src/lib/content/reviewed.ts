import type { Content } from '#lib/content/schema.ts';

export function selectReviewed(content: Content): Content {
	const decks = content.decks
		.map((deck) => ({ ...deck, words: deck.words.filter((word) => word.reviewed) }))
		.filter((deck) => deck.words.length > 0);

	const grammar = content.grammar
		.filter((point) => point.reviewed)
		.map((point) => ({ ...point, items: point.items.filter((item) => item.reviewed) }))
		.filter((point) => point.items.length > 0);

	return { decks, grammar, released: content.released };
}
