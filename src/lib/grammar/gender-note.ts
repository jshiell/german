import type { Article } from '#lib/articles.ts';
import type { GrammarItem } from '#lib/content/schema.ts';
import { joinRuns, type Run } from '#lib/glossary/runs.ts';

type Gender = NonNullable<Extract<GrammarItem, { type: 'typed' }>['noun']>['gender'];

const ARTICLE: Record<Gender, Article> = {
	masculine: 'der',
	feminine: 'die',
	neuter: 'das',
	plural: 'die'
};

/** "Bus is masculine (der Bus)" for an item that names its noun, else no runs. */
export function genderNoteRuns(item: GrammarItem): Run[] {
	if (item.type === 'order' || !item.noun) return [];
	const { word, gender } = item.noun;
	const verb = gender === 'plural' ? 'are' : 'is';
	return [
		{ text: word, lang: 'de' },
		{ text: ` ${verb} ${gender} (` },
		{ text: `${ARTICLE[gender]} ${word}`, lang: 'de' },
		{ text: ')' }
	];
}

export function genderNote(item: GrammarItem): string | null {
	return joinRuns(genderNoteRuns(item)) || null;
}
