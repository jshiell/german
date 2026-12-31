export const WORD = /\p{L}+(?:-\p{L}+)*/gu;
/** The hint in brackets on a gap sentence, German, English or both. */
export const CUE = /\([^)]*\)/g;

/** The English words that hints use, as written; any other word is taken as German. */
const ENGLISH = new Set(
	`a accusative action after against ago already although and are article as at because before
	behind both by child claims clause closed dative despite doctor doing during every film for
	form formal front genitive give hand help house if in is it last lives main man missing neither
	neuter nevertheless next no nor not now of on one or other others past people plural polite
	possibility preposition present presumption probability purpose report say simple since
	singular so sold someone soon state storm strong subject than thanks that the there this time to
	topic under unreal until verb view what whenever where whether which while why with within
	without woman word workers`.split(/\s+/)
);

/** Listed English words that hints use as German too. */
const ALSO_GERMAN = new Set(['in']);

/** A word that is both is German where its comma-separated part of the hint has a "+". */
function isEnglish(cue: string, word: string, at: number): boolean {
	if (!ENGLISH.has(word)) return false;
	if (!ALSO_GERMAN.has(word)) return true;
	const part = cue.slice(cue.lastIndexOf(',', at) + 1).split(',')[0]!;
	return !part.includes('+');
}

/**
 * Where the English of a hint is, as `[from, to]` offsets in `cue`. English words make one run,
 * punctuation between them included, until a German word or a "+".
 */
export function englishRuns(cue: string): [number, number][] {
	const runs: [number, number][] = [];
	let open = false;
	for (const match of cue.matchAll(WORD)) {
		if (!isEnglish(cue, match[0], match.index)) {
			open = false;
			continue;
		}
		const to = match.index + match[0].length;
		const run = runs.at(-1);
		if (open && run && !cue.slice(run[1], match.index).includes('+')) run[1] = to;
		else runs.push([match.index, to]);
		open = true;
	}
	return runs;
}
