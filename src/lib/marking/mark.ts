export type MarkingRule = 'ae-for-ä' | 'oe-for-ö' | 'ue-for-ü' | 'ss-for-ß';

export interface MarkResult {
	outcome: 'correct' | 'accepted-with-note' | 'wrong';
	rules: MarkingRule[];
	expected: string;
}

const RULE_ORDER: MarkingRule[] = ['ae-for-ä', 'oe-for-ö', 'ue-for-ü', 'ss-for-ß'];

const REPLACEMENTS: Record<string, { rule: MarkingRule; text: string }> = {
	ä: { rule: 'ae-for-ä', text: 'ae' },
	ö: { rule: 'oe-for-ö', text: 'oe' },
	ü: { rule: 'ue-for-ü', text: 'ue' },
	Ä: { rule: 'ae-for-ä', text: 'Ae' },
	Ö: { rule: 'oe-for-ö', text: 'Oe' },
	Ü: { rule: 'ue-for-ü', text: 'Ue' },
	ß: { rule: 'ss-for-ß', text: 'ss' }
};

// Returns the rules used to read `answer` as `variant`, or null when it cannot be read as it.
function matchWithRules(answer: string, variant: string): MarkingRule[] | null {
	const used = new Set<MarkingRule>();
	let position = 0;
	for (const character of variant) {
		if (answer.startsWith(character, position)) {
			position += character.length;
			continue;
		}
		const replacement = REPLACEMENTS[character];
		if (!replacement || !answer.startsWith(replacement.text, position)) return null;
		used.add(replacement.rule);
		position += replacement.text.length;
	}
	if (position !== answer.length) return null;
	return RULE_ORDER.filter((rule) => used.has(rule));
}

export function mark(rawAnswer: string, rawAccepted: string[]): MarkResult {
	const answer = rawAnswer.trim().normalize('NFC');
	const accepted = rawAccepted.map((variant) => variant.normalize('NFC'));
	const [first] = accepted;
	if (first === undefined) throw new Error('mark needs at least one accepted answer');
	const exact = accepted.find((variant) => variant === answer);
	if (exact !== undefined) return { outcome: 'correct', rules: [], expected: exact };
	for (const variant of accepted) {
		const rules = matchWithRules(answer, variant);
		if (rules) return { outcome: 'accepted-with-note', rules, expected: variant };
	}
	return { outcome: 'wrong', rules: [], expected: first };
}
