export const WORD = /\p{L}+(?:-\p{L}+)*/gu;
/** The hint in brackets on a gap sentence, German, English or both. */
export const CUE = /\([^)]*\)/g;

/** The English words that hints use, as written; any other word is read as German. */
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

/** The German words that hints use, as written. */
const GERMAN = new Set(
	`abholen abreisen abreißen abschließen als alt an anfangen ankommen anrufen Apfel arbeiten
	aufstehen Auto backen bar Baum begrüßen bekannt besetzen bestehen bestellen besuchen bitten blau
	bleiben brauchen bringen Bruder Buch da das decken dem denken der die du duschen dürfen ein eine
	einführen einkaufen er erhöhen essen fahren finden fragen frisch gehen gern gut haben helfen
	Herr hoch hören I ich ihr II in interessant jung Junge kalt kaufen kein Kind Kinder klein kochen
	kommen Konjunktiv kosten können lachen lassen laufen lernen lesen machen mein Mensch merken
	mitkommen möchten müssen Name neu parken Partizip recyceln regnen reparieren retten schlafen
	schnell schreiben Schwester sehen sein seine sich Sie sie sollen spielen sprechen stark stehlen
	steigen Student Stuhl suchen tanzen telefonieren teuer Tourist trinken unterschreiben verkaufen
	verpassen verschlechtern verspäten verstehen verwandt viel warm warten weinen wenn werden
	wiedersehen wir wissen wo wohnen wollen zerbrechen zu zumachen öffnen üben`.split(/\s+/)
);

/** A word that is both is German where its comma-separated part of the hint has a "+". */
function isEnglish(cue: string, word: string, at: number): boolean {
	if (!ENGLISH.has(word)) return false;
	if (!GERMAN.has(word)) return true;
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

/** The hint words of `sentence` that are in neither list, so nothing says which language they are. */
export function unlistedHintWords(sentence: string): string[] {
	return [...sentence.matchAll(CUE)]
		.flatMap((cue) => cue[0].match(WORD) ?? [])
		.filter((word) => !ENGLISH.has(word) && !GERMAN.has(word));
}
