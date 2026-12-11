export type MarkingRule = 'ae-for-ä' | 'oe-for-ö' | 'ue-for-ü' | 'ss-for-ß';

export interface MarkResult {
	outcome: 'correct' | 'accepted-with-note' | 'wrong';
	rules: MarkingRule[];
	expected: string;
}

export function mark(answer: string, accepted: string[]): MarkResult {
	const exact = accepted.find((variant) => variant === answer);
	return { outcome: 'correct', rules: [], expected: exact ?? answer };
}
