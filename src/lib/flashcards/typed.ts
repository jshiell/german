import type { FlashCard } from '#lib/flashcards/cards.ts';
import { mark, type MarkResult } from '#lib/marking/mark.ts';
import type { GradeName } from '#lib/scheduling/scheduler.ts';

export function typedAvailable(card: FlashCard): boolean {
	return card.direction === 'en-de';
}

/** Nouns take the lemma with or without its article; every other word takes the lemma. */
export function markTyped(card: FlashCard, answer: string): MarkResult {
	const { lemma, article } = card.word;
	return mark(answer, article ? [`${article} ${lemma}`, lemma] : [lemma]);
}

export function autoGrade(result: MarkResult): GradeName {
	return result.outcome === 'wrong' ? 'again' : 'good';
}
