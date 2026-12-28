import { autoGrade } from '#lib/marking/grade.ts';
import { GAP_MARKER, type GrammarItem } from '#lib/content/schema.ts';
import { CUE } from '#lib/glossary/words.ts';
import { normaliseOrder } from '#lib/grammar/order.ts';
import { markChoice, markWritten, type MarkResult } from '#lib/marking/mark.ts';

/** Right (exactly or with a note) is Good, wrong is Again; grammar has no self-grade. */
export const gapGrade = autoGrade;

/** A typed item is marked as text, a choice by exact membership, an order item by its words. */
export function markGap(item: GrammarItem, answer: string): MarkResult {
	if (item.type === 'typed') return markWritten(answer, item.accepted);
	if (item.type === 'order') return markOrder(answer, item.accepted);
	const { outcome, expected } = markChoice(answer, item.accepted);
	return { outcome, rules: [], expected };
}

function markOrder(answer: string, accepted: string[]): MarkResult {
	const given = normaliseOrder(answer);
	const match = accepted.find((sentence) => normaliseOrder(sentence) === given);
	return match === undefined
		? { outcome: 'wrong', rules: [], expected: accepted[0]! }
		: { outcome: 'correct', rules: [], expected: match };
}

/**
 * The sentence with the gap filled by `answer` (callers pass the expected answer, not the learner's).
 * The answer to an order item is the whole sentence.
 */
export function fillGap(item: GrammarItem, answer: string): string {
	if (item.type === 'order') return answer;
	return item.sentence.replace(GAP_MARKER, answer);
}

/** The completed sentence as it is read aloud: a cue is a hint to the learner, not part of it. */
export function spokenText(item: GrammarItem, answer: string): string {
	return fillGap(item, answer).replace(CUE, '').trim();
}
