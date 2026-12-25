export interface Segment {
	text: string;
	word: boolean;
}

const WORD = /\p{L}+(?:-\p{L}+)*/gu;
/** The hint in brackets on a gap sentence, German or English: the data does not say which. */
export const CUE = /\([^)]*\)/g;

/** `text` as words and the runs between them; joined, they give `text` back. */
export function splitWords(text: string, { gap = false }: { gap?: boolean } = {}): Segment[] {
	const cues = gap
		? [...text.matchAll(CUE)].map((cue) => [cue.index, cue.index + cue[0].length] as const)
		: [];
	const segments: Segment[] = [];
	let end = 0;
	for (const match of text.matchAll(WORD)) {
		if (cues.some(([from, to]) => match.index >= from && match.index < to)) continue;
		if (match.index > end) segments.push({ text: text.slice(end, match.index), word: false });
		segments.push({ text: match[0], word: true });
		end = match.index + match[0].length;
	}
	if (end < text.length) segments.push({ text: text.slice(end), word: false });
	return segments;
}
