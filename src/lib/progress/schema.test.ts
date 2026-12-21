import { describe, expect, it } from 'vitest';
import { KEY_PREFIX, recordKey } from '#lib/progress/schema.ts';

describe('recordKey', () => {
	it('builds a card key from the item and direction', () => {
		expect(recordKey({ kind: 'card', itemId: 'w1', direction: 'de-en' })).toBe('card:w1:de-en');
	});

	it('builds a point key from the item', () => {
		expect(recordKey({ kind: 'point', itemId: 'p1' })).toBe('point:p1');
	});
});

describe('KEY_PREFIX', () => {
	it('is the literal prefix of each kind of key', () => {
		expect(KEY_PREFIX).toEqual({ card: 'card:', point: 'point:' });
	});

	it('starts every key of its kind', () => {
		expect(recordKey({ kind: 'card', itemId: 'w1', direction: 'en-de' })).toMatch(
			new RegExp(`^${KEY_PREFIX.card}`)
		);
		expect(recordKey({ kind: 'point', itemId: 'p1' })).toMatch(new RegExp(`^${KEY_PREFIX.point}`));
	});
});
