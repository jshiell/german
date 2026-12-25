import type { FlashCard } from '#lib/flashcards/cards.ts';
import { bareForm } from '#lib/content/bare-form.ts';
import { autoGrade } from '#lib/marking/grade.ts';
import { mark, normaliseAnswer, type MarkResult } from '#lib/marking/mark.ts';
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

const LEADING_PRONOUN = /^(er|sie|es)(\s+|$)/i;

export interface MarkedForm {
	result: MarkResult;
	/** What was marked: the answer without a leading pronoun. */
	answer: string;
}

/** Marks the present, past and perfect in turn. One wrong box fails the card. */
export function markForms(
	card: FlashCard,
	answers: string[]
): { results: MarkedForm[]; grade: GradeName } {
	const { present, past, perfect } = card.word.forms!;
	const results = [present, past, perfect].map((accepted, i) => {
		const answer = normaliseAnswer(answers[i]!).replace(LEADING_PRONOUN, '');
		return { result: mark(answer, accepted), answer };
	});
	const failed = results.find(({ result }) => result.outcome === 'wrong');
	return { results, grade: autoGrade((failed ?? results[0]!).result) };
}
