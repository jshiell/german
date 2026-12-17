import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadContentDir } from '#lib/content/load.ts';
import { explanationParagraphs } from '#lib/grammar/explanation.ts';
import { LEVELS } from '#lib/levels.ts';

const seedDir = path.join(import.meta.dirname, '..', '..', '..', 'content');

describe('seed content', () => {
	const { errors, content } = loadContentDir(seedDir);

	it('validates', () => {
		expect(errors).toEqual([]);
	});

	it.each(LEVELS)('lists every %s deck and point in the order', (level) => {
		const levels = JSON.parse(fs.readFileSync(path.join(seedDir, 'levels.json'), 'utf8'));
		const listed = levels.order?.[level] ?? {};

		const decks = content.decks.filter((d) => d.level === level).map((d) => d.topic);
		const points = content.grammar.filter((p) => p.level === level).map((p) => p.id);

		expect([...decks].sort()).toEqual([...(listed.decks ?? [])].sort());
		expect([...points].sort()).toEqual([...(listed.points ?? [])].sort());
	});

	// A2 joins in the next commit, once its explanations are split.
	it.each(LEVELS.filter((level) => level === 'A1'))(
		'keeps every %s explanation paragraph at 300 characters or fewer',
		(level) => {
			const offenders = content.grammar
				.filter((p) => p.level === level)
				.filter((p) => explanationParagraphs(p.explanation).some((text) => text.length > 300))
				.map((p) => p.id);

			expect(offenders).toEqual([]);
		}
	);

	it.each(LEVELS)(
		'capitalises every %s answer option of a gap that starts the sentence',
		(level) => {
			const offenders = content.grammar
				.filter((p) => p.level === level)
				.flatMap((p) => p.items)
				.filter((item) => item.sentence.startsWith('___'))
				.filter((item) =>
					[...item.accepted, ...('distractors' in item ? item.distractors : [])].some(
						(option) => !/^\p{Lu}/u.test(option)
					)
				)
				.map((item) => item.id);

			expect(offenders).toEqual([]);
		}
	);

	it('keeps language names out of the nouns, so the gender drill skips them', () => {
		const languages = ['englisch', 'deutsch-sprache', 'franzoesisch', 'spanisch', 'italienisch'];
		const words = content.decks.flatMap((d) => d.words).filter((w) => languages.includes(w.id));

		expect(words.map((w) => w.id).sort()).toEqual([...languages].sort());
		for (const word of words) {
			expect(word.pos).toBe('other');
			expect(word.article).toBeUndefined();
		}
	});

	it('has an A1 deck with a word and an A1 grammar point', () => {
		expect(content.decks.some((d) => d.level === 'A1' && d.words.length > 0)).toBe(true);
		expect(content.grammar.some((p) => p.level === 'A1' && p.items.length > 0)).toBe(true);
	});
});
