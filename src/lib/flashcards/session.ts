import type { GradeName } from '#lib/scheduling/scheduler.ts';

/** A card due sooner than this after grading comes round again in the same session. */
export const SESSION_REPEAT_WINDOW_MS = 20 * 60_000;

export type GradeCounts = Record<GradeName, number>;

export interface Session<T extends { key: string }> {
	queue: readonly T[];
	counts: GradeCounts;
}

export interface SessionSummary {
	reviewed: number;
	counts: GradeCounts;
	done: boolean;
}

export function startSession<T extends { key: string }>(cards: T[]): Session<T> {
	return { queue: cards, counts: { again: 0, hard: 0, good: 0, easy: 0 } };
}

export function currentCard<T extends { key: string }>(session: Session<T>): T | undefined {
	return session.queue[0];
}

/** Grades the current card; `nextDueAt` is when the scheduler wants it again. */
export function answer<T extends { key: string }>(
	session: Session<T>,
	grade: GradeName,
	nextDueAt: number,
	now: number
): Session<T> {
	const [head, ...rest] = session.queue;
	if (!head) return session;
	const repeat = nextDueAt - now <= SESSION_REPEAT_WINDOW_MS;
	return {
		queue: repeat ? [...rest, head] : rest,
		counts: { ...session.counts, [grade]: session.counts[grade] + 1 }
	};
}

/** Drops the current card without grading it, for a card that was suspended. */
export function removeCurrent<T extends { key: string }>(session: Session<T>): Session<T> {
	return { ...session, queue: session.queue.slice(1) };
}

export function summary<T extends { key: string }>(session: Session<T>): SessionSummary {
	const { counts } = session;
	return {
		reviewed: counts.again + counts.hard + counts.good + counts.easy,
		counts,
		done: session.queue.length === 0
	};
}
