import type { GrammarItem } from '#lib/content/schema.ts';

type ChoiceItem = Extract<GrammarItem, { type: 'choice' }>;

/**
 * The first accepted answer and the distractors, rotated left by the point's review count,
 * so the right option moves between reviews without any randomness.
 */
export function choiceOptions(item: ChoiceItem, reps: number): string[] {
	const options = [item.accepted[0]!, ...item.distractors];
	const shift = reps % options.length;
	return [...options.slice(shift), ...options.slice(0, shift)];
}
