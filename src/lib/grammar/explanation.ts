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
