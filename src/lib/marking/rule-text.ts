import type { MarkingRule } from '#lib/marking/mark.ts';

const texts: Record<MarkingRule, string> = {
	'ae-for-ä': 'ae for ä',
	'oe-for-ö': 'oe for ö',
	'ue-for-ü': 'ue for ü',
	'ss-for-ß': 'ss for ß',
	case: 'different capitalisation'
};

export function ruleText(rule: MarkingRule): string {
	return texts[rule];
}
