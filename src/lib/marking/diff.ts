import { normaliseAnswer, withoutFinalPunctuation } from '#lib/marking/mark.ts';

export interface Segment {
	text: string;
	wrong: boolean;
}

export interface AnswerDiff {
	answer: Segment[];
	expected: Segment[];
}

/** Lengths of the longest common subsequence of every pair of prefixes. */
function prefixLengths(a: string[], b: string[]): number[][] {
	const table = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
	for (let i = 1; i <= a.length; i++) {
		for (let j = 1; j <= b.length; j++) {
			table[i]![j] =
				a[i - 1] === b[j - 1]
					? table[i - 1]![j - 1]! + 1
					: Math.max(table[i - 1]![j]!, table[i]![j - 1]!);
		}
	}
	return table;
}

/** Marks which positions of each side lie outside the alignment, walking from the end. */
function unmatched(a: string[], b: string[]): { a: boolean[]; b: boolean[] } {
	const table = prefixLengths(a, b);
	const wrongA = new Array<boolean>(a.length).fill(true);
	const wrongB = new Array<boolean>(b.length).fill(true);
	let i = a.length;
	let j = b.length;
	while (i > 0 && j > 0) {
		if (a[i - 1] === b[j - 1]) {
			wrongA[--i] = false;
			wrongB[--j] = false;
		} else if (table[i - 1]![j]! >= table[i]![j - 1]!) {
			i--;
		} else {
			j--;
		}
	}
	return { a: wrongA, b: wrongB };
}

function toSegments(units: string[], wrong: boolean[]): Segment[] {
	const segments: Segment[] = [];
	units.forEach((unit, index) => {
		const flag = wrong[index] ?? false;
		const last = segments.at(-1);
		if (last && last.wrong === flag) last.text += unit;
		else segments.push({ text: unit, wrong: flag });
	});
	return segments;
}

/**
 * Aligns the typed answer with the expected one (case-insensitive, by code point)
 * and flags the characters on each side that have no counterpart.
 */
export function diffAnswer(rawAnswer: string, expected: string): AnswerDiff {
	const answerUnits = [...withoutFinalPunctuation(normaliseAnswer(rawAnswer))];
	const expectedUnits = [...expected];
	const { a, b } = unmatched(
		answerUnits.map((unit) => unit.toLowerCase()),
		expectedUnits.map((unit) => unit.toLowerCase())
	);
	return { answer: toSegments(answerUnits, a), expected: toSegments(expectedUnits, b) };
}
