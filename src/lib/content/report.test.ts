import { describe, expect, it } from 'vitest';
import { contentReport } from '#lib/content/report.ts';
import type { Content } from '#lib/content/schema.ts';

const content: Content = {
	decks: [
		{
			level: 'A1',
			topic: 'food',
			words: [
				{
					id: 'essen',
					lemma: 'essen',
					pos: 'verb',
					gloss: 'to eat',
					example: { de: 'x', en: 'x' },
					reviewed: true,
					forms: { present: ['isst'], past: ['aß'], perfect: ['hat gegessen'], reviewed: true }
				},
				{
					id: 'trinken',
					lemma: 'trinken',
					pos: 'verb',
					gloss: 'to drink',
					example: { de: 'x', en: 'x' },
					reviewed: false,
					forms: {
						present: ['trinkt'],
						past: ['trank'],
						perfect: ['hat getrunken'],
						reviewed: false
					}
				}
			]
		}
	],
	grammar: [
		{
			id: 'sein',
			level: 'A1',
			title: 'sein',
			explanation: 'sein',
			reviewed: true,
			items: [
				{
					id: 'sein-ich',
					type: 'typed',
					sentence: 'Ich ___.',
					translation: 'I.',
					accepted: ['bin'],
					reviewed: true
				}
			]
		}
	],
	released: ['A1']
};

describe('contentReport', () => {
	it('counts content per level', () => {
		const report = contentReport(content);

		expect(report.A1).toEqual({
			words: 2,
			wordsReviewed: 1,
			forms: 2,
			formsReviewed: 1,
			points: 1,
			items: 1,
			itemsReviewed: 1,
			released: true
		});
	});

	it('lists every level, empty ones at zero and not released', () => {
		const report = contentReport(content);

		expect(Object.keys(report)).toEqual(['A1', 'A2', 'B1', 'B2']);
		expect(report.B2).toEqual({
			words: 0,
			wordsReviewed: 0,
			forms: 0,
			formsReviewed: 0,
			points: 0,
			items: 0,
			itemsReviewed: 0,
			released: false
		});
	});
});
