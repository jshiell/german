export type MarkingRule = 'ae-for-ä' | 'oe-for-ö' | 'ue-for-ü' | 'ss-for-ß' | 'case';

export interface MarkResult {
	outcome: 'correct' | 'accepted-with-note' | 'wrong';
	rules: MarkingRule[];
	expected: string;
	/** Wrong, but only a slip away from the expected word. */
	nearMiss?: true;
}

const RULE_ORDER: MarkingRule[] = ['ae-for-ä', 'oe-for-ö', 'ue-for-ü', 'ss-for-ß', 'case'];

const REPLACEMENTS: Record<string, { rule: MarkingRule; text: string }> = {
	ä: { rule: 'ae-for-ä', text: 'ae' },
	ö: { rule: 'oe-for-ö', text: 'oe' },
	ü: { rule: 'ue-for-ü', text: 'ue' },
	Ä: { rule: 'ae-for-ä', text: 'Ae' },
	Ö: { rule: 'oe-for-ö', text: 'Oe' },
	Ü: { rule: 'ue-for-ü', text: 'Ue' },
	ß: { rule: 'ss-for-ß', text: 'ss' }
};

/** The text with its umlauts and ß written as ae, oe, ue and ss. */
export function writtenOut(text: string): string {
	return text.replace(/[äöüÄÖÜß]/g, (character) => REPLACEMENTS[character]!.text);
}

// Returns the rules used to read `answer` as `variant`, or null when it cannot be read as it.
function matchWithRules(answer: string, variant: string): MarkingRule[] | null {
	const used = new Set<MarkingRule>();
	let position = 0;
	for (const character of variant) {
		const written = answer.slice(position, position + character.length);
		if (written === character) {
			position += character.length;
			continue;
		}
		if (written.toLowerCase() === character.toLowerCase()) {
			used.add('case');
			position += character.length;
			continue;
		}
		const replacement = REPLACEMENTS[character];
		if (!replacement) return null;
		const writtenOut = answer.slice(position, position + replacement.text.length);
		if (writtenOut.toLowerCase() !== replacement.text.toLowerCase()) return null;
		used.add(replacement.rule);
		if (writtenOut !== replacement.text) used.add('case');
		position += replacement.text.length;
	}
	if (position !== answer.length) return null;
	return RULE_ORDER.filter((rule) => used.has(rule));
}

export function normaliseAnswer(rawAnswer: string): string {
	return rawAnswer.trim().replace(/\s+/g, ' ').normalize('NFC');
}

/** The text without the full stops, exclamation marks and question marks that end it. */
export function withoutFinalPunctuation(text: string): string {
	return text.replace(/[\s.!?]+$/, '');
}

/** Marks typed text, where a final mark on either side does not count. */
export function markWritten(answer: string, accepted: string[]): MarkResult {
	return mark(withoutFinalPunctuation(answer), accepted.map(withoutFinalPunctuation));
}

export function mark(rawAnswer: string, rawAccepted: string[]): MarkResult {
	const answer = normaliseAnswer(rawAnswer);
	const accepted = rawAccepted.map(normaliseAnswer);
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

export interface ChoiceResult {
	outcome: 'correct' | 'wrong';
	expected: string;
}

// For picking from fixed options: exact membership only, with no trimming and no rules.
export function markChoice(chosen: string, rawAccepted: string[]): ChoiceResult {
	const accepted = rawAccepted.map((variant) => variant.normalize('NFC'));
	const [first] = accepted;
	if (first === undefined) throw new Error('markChoice needs at least one accepted answer');
	const normalisedChoice = chosen.normalize('NFC');
	const match = accepted.find((variant) => variant === normalisedChoice);
	return match === undefined
		? { outcome: 'wrong', expected: first }
		: { outcome: 'correct', expected: match };
}
