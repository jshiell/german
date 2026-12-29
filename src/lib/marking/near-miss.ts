import { mark, normaliseAnswer, withoutFinalPunctuation, writtenOut } from '#lib/marking/mark.ts';

/** Whether `typed` is `expected` with one letter missing, extra, replaced or swapped with the next. */
function isOneSlip(typed: string[], expected: string[]): boolean {
	let start = 0;
	while (start < typed.length && typed[start] === expected[start]) start++;
	const rest = (units: string[], from: number) => units.slice(start + from).join('');
	return (
		rest(typed, 1) === rest(expected, 1) ||
		rest(typed, 0) === rest(expected, 1) ||
		rest(typed, 1) === rest(expected, 0) ||
		(typed[start] === expected[start + 1] &&
			typed[start + 1] === expected[start] &&
			rest(typed, 2) === rest(expected, 2))
	);
}

// Shorter words are too often one letter from another, such as der and die.
const SHORTEST_WORD = 4;

const words = (text: string) =>
	withoutFinalPunctuation(normaliseAnswer(text)).toLowerCase().split(' ');

/** Compares a word that marking rejects both as typed and written out. */
function isSlippedWord(typed: string, expected: string): boolean {
	const [typedOut, expectedOut] = [writtenOut(typed), writtenOut(expected)];
	return (
		// Alike only when written out: ß typed for ss.
		typedOut === expectedOut ||
		isOneSlip([...typed], [...expected]) ||
		isOneSlip([...typedOut], [...expectedOut])
	);
}

/** Whether one word is a slip and marking accepts every other. */
function isSlipInOneWord(answer: string[], form: string[]): boolean {
	if (answer.length !== form.length) return false;
	const differing = form
		.map((expected, i) => ({ typed: answer[i]!, expected }))
		.filter(({ typed, expected }) => mark(typed, [expected]).outcome === 'wrong');
	const [slip] = differing;
	return (
		differing.length === 1 &&
		[...slip!.expected].length >= SHORTEST_WORD &&
		isSlippedWord(slip!.typed, slip!.expected)
	);
}

/** Whether a wrong answer is only a slip away from one of the accepted forms. */
export function isNearMiss(answer: string, forms: string[]): boolean {
	return forms.some((form) => isSlipInOneWord(words(answer), words(form)));
}
