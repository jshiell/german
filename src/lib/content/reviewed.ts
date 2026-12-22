import type { Content } from '#lib/content/schema.ts';

export function selectReviewed(content: Content): Content {
	const decks = content.decks
		.map((deck) => ({ ...deck, words: deck.words.filter((word) => word.reviewed) }))
		.filter((deck) => deck.words.length > 0);

	const grammar = content.grammar
		.filter((point) => point.reviewed)
		.map((point) => ({ ...point, items: point.items.filter((item) => item.reviewed) }))
		.filter((point) => point.items.length > 0);

	const glossary = content.glossary?.filter((entry) => entry.reviewed) ?? [];

	return {
		decks,
		grammar,
		...(glossary.length > 0 ? { glossary } : {}),
		released: content.released
	};
}
