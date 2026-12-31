import { CUE, englishRuns, WORD } from '#lib/glossary/cue.ts';

export interface Segment {
	text: string;
	word: boolean;
	/** Set on the English of a gap hint. */
	lang?: 'en';
}

/** `text` as words, English hint runs and the text between them; joined, they give `text` back. */
export function splitWords(text: string, { gap = false }: { gap?: boolean } = {}): Segment[] {
	const cues = gap
		? [...text.matchAll(CUE)].map((cue) => ({
				from: cue.index,
				to: cue.index + cue[0].length,
				english: englishRuns(cue[0])
			}))
		: [];
	const words = [...text.matchAll(WORD)]
		.filter((match) => !cues.some(({ from, to }) => match.index >= from && match.index < to))
		.map((match) => ({ from: match.index, to: match.index + match[0].length, word: true }));
	const english = cues.flatMap((cue) =>
		cue.english.map(([from, to]) => ({
			from: cue.from + from,
			to: cue.from + to,
			word: false,
			lang: 'en' as const
		}))
	);
	const segments: Segment[] = [];
	let end = 0;
	for (const { from, to, ...marks } of [...words, ...english].sort((a, b) => a.from - b.from)) {
		if (from > end) segments.push({ text: text.slice(end, from), word: false });
		segments.push({ text: text.slice(from, to), ...marks });
		end = to;
	}
	if (end < text.length) segments.push({ text: text.slice(end), word: false });
	return segments;
}
