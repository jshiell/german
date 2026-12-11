import { describe, expect, it } from 'vitest';
import { LEVELS, isLevel } from '#lib/levels.ts';

describe('LEVELS', () => {
	it('lists the CEFR levels from A1 to B2 in order', () => {
		expect(LEVELS).toEqual(['A1', 'A2', 'B1', 'B2']);
	});
});

describe('isLevel', () => {
	it('accepts a listed level', () => {
		expect(isLevel('B2')).toBe(true);
	});

	it('rejects levels outside A1 to B2', () => {
		expect(isLevel('C1')).toBe(false);
	});

	it('is case-sensitive', () => {
		expect(isLevel('b2')).toBe(false);
	});
});
