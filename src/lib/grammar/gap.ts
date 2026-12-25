import { autoGrade } from '#lib/marking/grade.ts';
import { GAP_MARKER, type GrammarItem } from '#lib/content/schema.ts';
import { mark, markChoice, type MarkResult } from '#lib/marking/mark.ts';

/** Right (exactly or with a note) is Good, wrong is Again; grammar has no self-grade. */
export const gapGrade = autoGrade;

/** A typed item is marked as text, a choice by exact membership; both give a `MarkResult`. */
export function markGap(item: GrammarItem, answer: string): MarkResult {
	if (item.type === 'typed') return mark(answer, item.accepted);
	const { outcome, expected } = markChoice(answer, item.accepted);
	return { outcome, rules: [], expected };
}

/**
 * The sentence with the gap filled by `answer` (callers pass the expected answer, not the learner's).
 * The answer to an order item is the whole sentence.
 */
export function fillGap(item: GrammarItem, answer: string): string {
	if (item.type === 'order') return answer;
	return item.sentence.replace(GAP_MARKER, answer);
}
