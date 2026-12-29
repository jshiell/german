import type { FlashCard } from '#lib/flashcards/cards.ts';
import { bareForm, LEADING_PRONOUN } from '#lib/content/bare-form.ts';
import { autoGrade } from '#lib/marking/grade.ts';
import { isNearMiss } from '#lib/marking/near-miss.ts';
import {
	markWritten,
	normaliseAnswer,
	withoutFinalPunctuation,
	type MarkResult
} from '#lib/marking/mark.ts';
import type { GradeName } from '#lib/scheduling/scheduler.ts';

export function typedAvailable(card: FlashCard): boolean {
	return card.direction !== 'de-en';
}

/** Dictation asks for the German word, so only the card that asks for it can be heard instead. */
export function listenAvailable(card: FlashCard): boolean {
	return card.direction === 'en-de';
}

const spelling = (text: string) => text.replace(/[\s\p{P}]/gu, '').toLowerCase();

/**
 * Marks dictation: as `markTyped`, but an alternative counts only if it spells the word that was
 * said another way. A different word with the same meaning was not heard.
 */
export function markHeard(card: FlashCard, answer: string): MarkResult {
	const { lemma, article, alternatives = [] } = card.word;
	// "die Vorgesetzte" beside der Vorgesetzte is spelt like the lemma, but was not said.
	const spellings = alternatives.filter(
		(alternative) =>
			spelling(bareForm(alternative, article !== undefined)) === spelling(lemma) &&
			!(bareForm(alternative, true) === lemma && !alternative.startsWith(`${article} `))
	);
	return markTyped({ ...card, word: { ...card.word, alternatives: spellings } }, answer);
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
	const result = markWritten(answer, [...lemmaForms, ...alternativeForms]);
	return result.outcome === 'wrong' && isNearMiss(answer, lemmaForms)
		? { ...result, nearMiss: true }
		: result;
}

export interface MarkedForm {
	result: MarkResult;
	/** What was marked: the answer without a leading pronoun or a final mark. */
	answer: string;
}

/** Marks the present, past and perfect in turn. One wrong box fails the card. */
export function markForms(
	card: FlashCard,
	answers: string[]
): { results: MarkedForm[]; grade: GradeName } {
	const { present, past, perfect } = card.word.forms!;
	const results = [present, past, perfect].map((accepted, i) => {
		const given = withoutFinalPunctuation(normaliseAnswer(answers[i]!));
		const answer = given.replace(LEADING_PRONOUN, '');
		return { result: markWritten(answer, accepted), answer };
	});
	const failed = results.find(({ result }) => result.outcome === 'wrong');
	return { results, grade: autoGrade((failed ?? results[0]!).result) };
}
