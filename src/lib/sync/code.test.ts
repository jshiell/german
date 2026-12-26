import { describe, expect, it } from 'vitest';
import { formatCode, newCode, readCode } from '#lib/sync/code.ts';

const bytes = (values: number[]) => () => new Uint8Array(values);

describe('newCode', () => {
	it('is 16 characters of the alphabet, one from each byte given', () => {
		const values = [0, 1, 9, 10, 17, 18, 31, 32, 33, 255, 128, 64, 30, 29, 28, 27];

		expect(newCode(bytes(values))).toBe('019AHJZ01Z00YXWV');
	});

	it('asks for 16 bytes', () => {
		const asked: number[] = [];

		newCode((length) => {
			asked.push(length);
			return new Uint8Array(length);
		});

		expect(asked).toEqual([16]);
	});
});

describe('formatCode', () => {
	it('shows groups of four', () => {
		expect(formatCode('0123456789ABCDEF')).toBe('0123-4567-89AB-CDEF');
	});
});

describe('readCode', () => {
	it.each([
		['as shown', '0123-4567-89AB-CDEF'],
		['in lower case', '0123456789abcdef'],
		['with spaces', ' 0123 4567  89AB CDEF '],
		['with O, I and L', 'OI23-4567-89AB-CDEF'],
		['with lower-case o and l', 'ol23456789abcdef']
	])('reads a code typed %s', (_name, text) => {
		expect(readCode(text)).toBe('0123456789ABCDEF');
	});

	it.each(['', '0123456789ABCDE', '0123456789ABCDEFF', '0123456789ABCDEU', '0123456789ABCDE!'])(
		'is null for %j',
		(text) => {
			expect(readCode(text)).toBeNull();
		}
	);
});
