import { describe, expect, it } from 'vitest';
import { plural } from '#lib/plural.ts';

describe('plural', () => {
	it('keeps the noun for one', () => {
		expect(plural(1, 'card')).toBe('1 card');
	});

	it('adds an s for zero and many', () => {
		expect(plural(0, 'card')).toBe('0 cards');
		expect(plural(6, 'card')).toBe('6 cards');
	});
});
