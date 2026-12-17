/** Splits an explanation into paragraphs at blank lines; empty paragraphs are dropped. */
export function explanationParagraphs(explanation: string): string[] {
	return explanation
		.split(/\n\s*\n/)
		.map((paragraph) => paragraph.trim())
		.filter((paragraph) => paragraph !== '');
}
