import { describe, expect, it } from 'vitest';
import { errorMessage } from '#lib/error-message.ts';

describe('errorMessage', () => {
	it('gives the message of an Error', () => {
		expect(errorMessage(new Error('Quota exceeded'))).toBe('Quota exceeded');
	});

	it.each([
		['closed', 'closed'],
		[42, '42']
	])('gives a thrown %j as text', (thrown, text) => {
		expect(errorMessage(thrown)).toBe(text);
	});
});
