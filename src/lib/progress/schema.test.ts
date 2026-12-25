import { describe, expect, it } from 'vitest';
import { KEY_PREFIX, ProgressRecordSchema, recordKey } from '#lib/progress/schema.ts';

describe('recordKey', () => {
	it('builds a card key from the item and direction', () => {
		expect(recordKey({ kind: 'card', itemId: 'w1', direction: 'de-en' })).toBe('card:w1:de-en');
	});

	it('builds a point key from the item', () => {
		expect(recordKey({ kind: 'point', itemId: 'p1' })).toBe('point:p1');
	});
});

describe('ProgressRecordSchema', () => {
	it('takes a verb forms card', () => {
		const record = {
			key: 'card:gehen:forms',
			kind: 'card',
			itemId: 'gehen',
			direction: 'forms',
			suspended: false,
			schedule: {},
			updatedAt: 1
		};

		expect(ProgressRecordSchema.safeParse(record).success).toBe(true);
	});
});

describe('KEY_PREFIX', () => {
	it('is the literal prefix of each kind of key', () => {
		expect(KEY_PREFIX).toEqual({ card: 'card:', point: 'point:', gender: 'gender:' });
	});

	it('starts every key of its kind', () => {
		expect(recordKey({ kind: 'card', itemId: 'w1', direction: 'en-de' })).toMatch(
			new RegExp(`^${KEY_PREFIX.card}`)
		);
		expect(recordKey({ kind: 'point', itemId: 'p1' })).toMatch(new RegExp(`^${KEY_PREFIX.point}`));
	});
});
