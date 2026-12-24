import { describe, expect, it } from 'vitest';
import { ARTICLES } from '#lib/articles.ts';
import { bareForm } from '#lib/content/bare-form.ts';
import { GlossaryEntrySchema, WordSchema } from '#lib/content/schema.ts';

const word = {
	id: 'tisch',
	lemma: 'Tisch',
	pos: 'noun',
	gloss: 'table',
	example: { de: 'x', en: 'x' },
	reviewed: true
};

const entry = { form: 'tisch', meaning: 'table', reviewed: true };

describe('ARTICLES', () => {
	it('lists der, die and das', () => {
		expect(ARTICLES).toEqual(['der', 'die', 'das']);
	});
});

describe('where articles are read', () => {
	it.each(ARTICLES)('accepts %s', (article) => {
		expect(WordSchema.safeParse({ ...word, article }).success).toBe(true);
		expect(GlossaryEntrySchema.safeParse({ ...entry, article }).success).toBe(true);
		expect(bareForm(`${article} Tisch`, true)).toBe('Tisch');
	});

	it('takes no other article', () => {
		expect(WordSchema.safeParse({ ...word, article: 'den' }).success).toBe(false);
		expect(GlossaryEntrySchema.safeParse({ ...entry, article: 'den' }).success).toBe(false);
		expect(bareForm('den Tisch', true)).toBe('den Tisch');
		expect(bareForm('dasselbe', true)).toBe('dasselbe');
	});
});
