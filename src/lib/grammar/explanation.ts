import { joinRuns, type Run } from '#lib/glossary/runs.ts';

/** Splits an explanation into paragraphs at blank lines; empty paragraphs are dropped. */
export function explanationParagraphs(explanation: string): string[] {
	return explanation
		.split(/\n\s*\n/)
		.map((paragraph) => paragraph.trim())
		.filter((paragraph) => paragraph !== '');
}

/** `*der Tisch*`: stars round German, with no space just inside them. */
const MARK = /\*([^*\s](?:[^*]*[^*\s])?)\*/g;

/** The text of an explanation with its German marked; a star without a partner stays. */
export function markedRuns(text: string): Run[] {
	// Splitting on the one capture group puts the German at the odd places.
	return text
		.split(MARK)
		.map((part, i): Run => (i % 2 === 1 ? { text: part, lang: 'de' } : { text: part }))
		.filter((run) => run.text !== '');
}

export const stripMarks = (text: string): string => joinRuns(markedRuns(text));

/** Words that are German wherever they stand in an explanation; ones English also spells are left out. */
const ALWAYS_GERMAN = new Set(
	`der das den dem ein eine einen einem ich du er wir ihr nicht kein ist und wenn mit sie haben
	sich zu von auf aus dass weil ob wer wie wo wann würde werden konjunktiv partizip perfekt`.split(
		/\s+/
	)
);

/**
 * The words outside the marks that are plainly German. It cannot know every German word, so it
 * finds a missed mark and does not prove that there is none.
 */
export function unmarkedGerman(explanation: string): string[] {
	return markedRuns(explanation)
		.filter((run) => !run.lang)
		.flatMap((run) => run.text.match(/\p{L}+/gu) ?? [])
		.filter((word) => /[äöüß]/i.test(word) || ALWAYS_GERMAN.has(word.toLowerCase()));
}
