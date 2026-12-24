import { describe, expect, it } from 'vitest';
import { autoGrade } from '#lib/marking/grade.ts';

describe('autoGrade', () => {
	it.each([
		['correct', 'good'],
		['accepted-with-note', 'good'],
		['wrong', 'again']
	] as const)('%s grades %s', (outcome, grade) => {
		expect(autoGrade({ outcome, rules: [], expected: 'x' })).toBe(grade);
	});
});
