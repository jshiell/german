import { describe, expect, it } from 'vitest';
import { diffAnswer } from '#lib/marking/diff.ts';

const joined = (segments: { text: string }[]) => segments.map((s) => s.text).join('');

describe('diffAnswer', () => {
	it('marks a wrong letter on both sides', () => {
		expect(diffAnswer('tschuss', 'tschüss')).toEqual({
			answer: [
				{ text: 'tsch', wrong: false },
				{ text: 'u', wrong: true },
				{ text: 'ss', wrong: false }
			],
			expected: [
				{ text: 'tsch', wrong: false },
				{ text: 'ü', wrong: true },
				{ text: 'ss', wrong: false }
			]
		});
	});

	it('marks a missing letter in the expected answer only', () => {
		expect(diffAnswer('tchüss', 'tschüss')).toEqual({
			answer: [{ text: 'tchüss', wrong: false }],
			expected: [
				{ text: 't', wrong: false },
				{ text: 's', wrong: true },
				{ text: 'chüss', wrong: false }
			]
		});
	});

	it('marks nothing when the strings are equal', () => {
		expect(diffAnswer('Tisch', 'Tisch')).toEqual({
			answer: [{ text: 'Tisch', wrong: false }],
			expected: [{ text: 'Tisch', wrong: false }]
		});
	});

	it('marks everything for a different word', () => {
		expect(diffAnswer('xyz', 'abc')).toEqual({
			answer: [{ text: 'xyz', wrong: true }],
			expected: [{ text: 'abc', wrong: true }]
		});
	});

	it.each(['', '   '])('treats %j as an empty answer', (answer) => {
		expect(diffAnswer(answer, 'bin')).toEqual({
			answer: [],
			expected: [{ text: 'bin', wrong: true }]
		});
	});

	it('trims and normalises the answer', () => {
		const decomposed = 'tschüss';
		expect(diffAnswer(`  ${decomposed} `, 'tschüss')).toEqual({
			answer: [{ text: 'tschüss', wrong: false }],
			expected: [{ text: 'tschüss', wrong: false }]
		});
	});

	it('ignores case differences but marks a real error beside them', () => {
		expect(diffAnswer('TSCHUSS', 'tschüss')).toEqual({
			answer: [
				{ text: 'TSCH', wrong: false },
				{ text: 'U', wrong: true },
				{ text: 'SS', wrong: false }
			],
			expected: [
				{ text: 'tsch', wrong: false },
				{ text: 'ü', wrong: true },
				{ text: 'ss', wrong: false }
			]
		});
	});

	it('breaks ties by matching the end and marking the earlier repeated letter', () => {
		expect(diffAnswer('Brott', 'Brot')).toEqual({
			answer: [
				{ text: 'Bro', wrong: false },
				{ text: 't', wrong: true },
				{ text: 't', wrong: false }
			],
			expected: [{ text: 'Brot', wrong: false }]
		});
	});

	it('treats an astral character as one unit', () => {
		expect(diffAnswer('😀', '😁')).toEqual({
			answer: [{ text: '😀', wrong: true }],
			expected: [{ text: '😁', wrong: true }]
		});
	});

	it('merges neighbouring characters with the same flag', () => {
		const { answer } = diffAnswer('abXYcd', 'abcd');
		expect(answer).toEqual([
			{ text: 'ab', wrong: false },
			{ text: 'XY', wrong: true },
			{ text: 'cd', wrong: false }
		]);
	});

	it.each([
		['tschuss', 'tschüss'],
		['Brott', 'Brot'],
		['', 'bin'],
		['😀a', 'a😁']
	])('keeps every character: %j against %j', (answer, expected) => {
		const result = diffAnswer(answer, expected);
		expect(joined(result.answer)).toBe(answer.trim().normalize('NFC'));
		expect(joined(result.expected)).toBe(expected);
	});

	it('leaves the final mark out of the answer', () => {
		const { answer } = diffAnswer('Gutn Morgen!', 'Guten Morgen');
		expect(joined(answer)).toBe('Gutn Morgen');
	});

	it('counts a run of spaces as one', () => {
		expect(diffAnswer('  das  Brot ', 'das Brot').answer).toEqual([
			{ text: 'das Brot', wrong: false }
		]);
	});
});
