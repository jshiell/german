import type { Deck } from '#lib/content/schema.ts';
import { markChoice, type ChoiceResult } from '#lib/marking/mark.ts';

export const ARTICLES = ['der', 'die', 'das'] as const;
export type Article = (typeof ARTICLES)[number];

export interface GenderPrompt {
	wordId: string;
	lemma: string;
	article: Article;
}

/** One prompt per noun. The drill is practice only: it is never scheduled or stored. */
export function genderPrompts(deck: Deck): GenderPrompt[] {
	return deck.words.flatMap((word) =>
		word.pos === 'noun' && word.article
			? [{ wordId: word.id, lemma: word.lemma, article: word.article }]
			: []
	);
}

export function checkGender(prompt: GenderPrompt, chosen: string): ChoiceResult {
	return markChoice(chosen, [prompt.article]);
}
