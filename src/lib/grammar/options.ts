import type { GrammarItem } from '#lib/content/schema.ts';

type ChoiceItem = Extract<GrammarItem, { type: 'choice' }>;

/**
 * The first accepted answer and the distractors, rotated left by `shift` (see `optionShift`), so
 * the right option moves without any randomness.
 */
export function choiceOptions(item: ChoiceItem, shift: number): string[] {
	const options = [item.accepted[0]!, ...item.distractors];
	const start = shift % options.length;
	return [...options.slice(start), ...options.slice(0, start)];
}
