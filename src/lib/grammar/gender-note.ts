import type { Article } from '#lib/articles.ts';
import type { GrammarItem } from '#lib/content/schema.ts';

type Gender = NonNullable<Extract<GrammarItem, { type: 'typed' }>['noun']>['gender'];

const ARTICLE: Record<Gender, Article> = {
	masculine: 'der',
	feminine: 'die',
	neuter: 'das',
	plural: 'die'
};

/** "Bus is masculine (der Bus)" for an item that names its noun, else null. */
export function genderNote(item: GrammarItem): string | null {
	if (item.type === 'order' || !item.noun) return null;
	const { word, gender } = item.noun;
	const verb = gender === 'plural' ? 'are' : 'is';
	return `${word} ${verb} ${gender} (${ARTICLE[gender]} ${word})`;
}
