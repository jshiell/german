import type { MarkResult } from '#lib/marking/mark.ts';
import type { GradeName } from '#lib/scheduling/scheduler.ts';

export function autoGrade(result: MarkResult): GradeName {
	return result.outcome === 'wrong' ? 'again' : 'good';
}
