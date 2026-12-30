import type { GrammarItem } from '#lib/content/schema.ts';

type ChoiceItem = Extract<GrammarItem, { type: 'choice' }>;

/** A number that is the same for an id on every device. */
function hash(id: string): number {
	return [...id].reduce((total, char) => (total * 31 + char.charCodeAt(0)) >>> 0, 0);
}

/**
 * The first accepted answer and the distractors, rotated left by `shift` (see `optionShift`) plus
 * the item's own starting place, so the right option moves without any randomness here.
 */
export function choiceOptions(item: ChoiceItem, shift: number): string[] {
	const options = [item.accepted[0]!, ...item.distractors];
	const start = (shift + hash(item.id)) % options.length;
	return [...options.slice(start), ...options.slice(0, start)];
}
