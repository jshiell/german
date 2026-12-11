export type MarkingRule = 'ae-for-ä' | 'oe-for-ö' | 'ue-for-ü' | 'ss-for-ß';

export interface MarkResult {
	outcome: 'correct' | 'accepted-with-note' | 'wrong';
	rules: MarkingRule[];
	expected: string;
}

export function mark(rawAnswer: string, rawAccepted: string[]): MarkResult {
	const answer = rawAnswer.trim().normalize('NFC');
	const accepted = rawAccepted.map((variant) => variant.normalize('NFC'));
	const [first] = accepted;
	if (first === undefined) throw new Error('mark needs at least one accepted answer');
	const exact = accepted.find((variant) => variant === answer);
	if (exact !== undefined) return { outcome: 'correct', rules: [], expected: exact };
	return { outcome: 'wrong', rules: [], expected: first };
}
