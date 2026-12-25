import { z } from 'zod';
import { dayKey } from '#lib/time/day.ts';

/** What one "more" request adds, whatever the daily limit is. */
export const CARDS_STEP = 10;
export const POINTS_STEP = 5;

const AllowanceSchema = z.strictObject({
	day: z.string().min(1),
	cards: z.number().int().nonnegative(),
	points: z.number().int().nonnegative()
});

/** Extra new items the learner asked for on `day` (a local `YYYY-MM-DD`). */
export type Allowance = z.infer<typeof AllowanceSchema>;

export interface Extra {
	cards: number;
	points: number;
}

export function parseAllowance(value: unknown): Allowance | null {
	const parsed = AllowanceSchema.safeParse(value);
	return parsed.success ? parsed.data : null;
}

/** The extra new items allowed today; a grant from another day counts for nothing. */
export function extraToday(stored: Allowance | null, now: number, timeZone?: string): Extra {
	if (stored === null || stored.day !== dayKey(now, timeZone)) return { cards: 0, points: 0 };
	return { cards: stored.cards, points: stored.points };
}

export function grantMore(
	stored: Allowance | null,
	kind: keyof Extra,
	step: number,
	now: number,
	timeZone?: string
): Allowance {
	const today = extraToday(stored, now, timeZone);
	return { day: dayKey(now, timeZone), ...today, [kind]: today[kind] + step };
}

/** Whether asking for one more step would put anything new in the queue. */
export function moreAvailable(
	queueWith: (extra: number) => readonly unknown[],
	extra: number,
	step: number
): boolean {
	return queueWith(extra + step).length > queueWith(extra).length;
}
