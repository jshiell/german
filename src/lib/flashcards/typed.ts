import type { FlashCard } from '#lib/flashcards/cards.ts';
import { bareForm } from '#lib/content/bare-form.ts';
import { mark, type MarkResult } from '#lib/marking/mark.ts';
import type { GradeName } from '#lib/scheduling/scheduler.ts';

export function typedAvailable(card: FlashCard): boolean {
	return card.direction === 'en-de';
}

/**
 * A word with an article takes the lemma with or without it; every other word takes the lemma.
 * Each alternative is accepted as written, and for a word with an article also without its article.
 */
export function markTyped(card: FlashCard, answer: string): MarkResult {
	const { lemma, article, alternatives = [] } = card.word;
	const hasArticle = article !== undefined;
	const alternativeForms = alternatives.flatMap((alternative) =>
		hasArticle ? [alternative, bareForm(alternative, true)] : [alternative]
	);
	const lemmaForms = hasArticle ? [`${article} ${lemma}`, lemma] : [lemma];
	return mark(answer, [...lemmaForms, ...alternativeForms]);
}

export function autoGrade(result: MarkResult): GradeName {
	return result.outcome === 'wrong' ? 'again' : 'good';
}
