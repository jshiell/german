import { expect, it } from 'vitest';
import type { MarkingRule } from '#lib/marking/mark.ts';
import { ruleText } from '#lib/marking/rule-text.ts';

it.each([
	['ae-for-ä', 'ae for ä'],
	['oe-for-ö', 'oe for ö'],
	['ue-for-ü', 'ue for ü'],
	['ss-for-ß', 'ss for ß'],
	['case', 'different capitalisation']
] as [MarkingRule, string][])('%s reads %j', (rule, text) => {
	expect(ruleText(rule)).toBe(text);
});
