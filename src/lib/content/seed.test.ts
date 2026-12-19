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

	it.each(LEVELS)('keeps every %s explanation paragraph at 300 characters or fewer', (level) => {
		const offenders = content.grammar
			.filter((p) => p.level === level)
			.filter((p) => explanationParagraphs(p.explanation).some((text) => text.length > 300))
			.map((p) => p.id);

		expect(offenders).toEqual([]);
	});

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

	it.each(['B1', 'B2'])(
		'does not let a typed %s answer repeat the first word of its bracketed cue',
		(level) => {
			const offenders = content.grammar
				.filter((p) => p.level === level)
				.flatMap((p) => p.items)
				.filter((item) => item.type === 'typed')
				.filter((item) => {
					const cue = /\(([^()]*)\)$/
						.exec(item.sentence)?.[1]
						?.split(',')[0]
						?.trim()
						.normalize('NFC');
					return (
						cue !== undefined && item.accepted.some((answer) => answer.normalize('NFC') === cue)
					);
				})
				.map((item) => item.id);

			expect(offenders).toEqual([]);
		}
	);

	it('keeps the past form out of the B1 strong-verbs glosses, so the en-de card does not give it away', () => {
		const deck = content.decks.find((d) => d.level === 'B1' && d.topic === 'strong-verbs');
		const offenders = (deck?.words ?? []).filter((w) => w.gloss.includes('(')).map((w) => w.id);

		expect(deck?.words.length).toBeGreaterThan(0);
		expect(offenders).toEqual([]);
	});

	// Items whose gap is a determiner turn on the gender of the noun beside it.
	const DETERMINERS = new Set(
		(
			'der die das dem den des ein eine einen einem einer eines kein keine keinen keinem keiner ' +
			'mein meine meinen meinem meiner dein deine deinen deinem deiner sein seine seinen seinem ' +
			'seiner ihr ihre ihren ihrem ihrer unser unsere unseren unserem unserer euer eure euren ' +
			'eurem eurer zur zum im am ins beim vom'
		).split(' ')
	);
	// The usual error there is the preposition or the owner, not the noun's gender.
	const EXEMPT_FROM_NOUN = new Set([
		'time-prepositions-im',
		'time-prepositions-am',
		'possessives-seine',
		'possessives-ihr'
	]);
	const DETERMINER_ITEMS: [string, number][] = [
		['A1', 24],
		['A2', 14],
		['B1', 17],
		['B2', 4]
	];

	it.each(DETERMINER_ITEMS)('names the noun of every %s determiner gap', (level, count) => {
		const determinerItems = content.grammar
			.filter((p) => p.level === level)
			.flatMap((p) => p.items)
			.filter((item) => item.accepted.some((answer) => DETERMINERS.has(answer.toLowerCase())));

		expect(determinerItems).toHaveLength(count);
		expect(
			determinerItems
				.filter((item) => !EXEMPT_FROM_NOUN.has(item.id) && !item.noun)
				.map((item) => item.id)
		).toEqual([]);
	});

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
