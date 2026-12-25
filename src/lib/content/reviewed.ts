import type { Content, Word } from '#lib/content/schema.ts';

/** Forms are reviewed on their own, so a reviewed word can ship without them. */
function withoutDraftForms(word: Word): Word {
	if (word.forms?.reviewed !== false) return word;
	const kept = { ...word };
	delete kept.forms;
	return kept;
}

export function selectReviewed(content: Content): Content {
	const decks = content.decks
		.map((deck) => ({
			...deck,
			words: deck.words.filter((word) => word.reviewed).map(withoutDraftForms)
		}))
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
