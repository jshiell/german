/** A stretch of English-page text; a German one is marked so it is read as German. */
export interface Run {
	text: string;
	lang?: 'de';
}

export const joinRuns = (runs: Run[]): string => runs.map((run) => run.text).join('');
