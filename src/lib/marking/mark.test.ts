import { describe, expect, it } from 'vitest';
import { mark } from '#lib/marking/mark.ts';

describe('mark', () => {
	it.each([
		['a single variant', 'Essen', ['Essen'], 'Essen'],
		['the second variant', 'Speise', ['Essen', 'Speise'], 'Speise']
	])('an exact answer is correct: %s', (_label, answer, accepted, expected) => {
		expect(mark(answer, accepted)).toEqual({ outcome: 'correct', rules: [], expected });
	});
});
