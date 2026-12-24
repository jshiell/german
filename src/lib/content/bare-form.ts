import { ARTICLES } from '#lib/articles.ts';

export const ARTICLE_PREFIX = new RegExp(`^(${ARTICLES.join('|')})(\\s+|$)`);

/** An answer without its leading article (only words with an article carry one), trimmed and NFC. */
export function bareForm(answer: string, hasArticle: boolean): string {
	const text = answer.trim().normalize('NFC');
	return hasArticle ? text.replace(ARTICLE_PREFIX, '') : text;
}
