import type { GradeName } from '#lib/scheduling/scheduler.ts';

/** An item due sooner than this after grading comes round again in the same session. */
export const SESSION_REPEAT_WINDOW_MS = 20 * 60_000;

export type GradeCounts = Record<GradeName, number>;

export interface Session<T extends { key: string }> {
	queue: readonly T[];
	counts: GradeCounts;
	/** Set once an item has left the queue without a grade: suspended or marked known. */
	dropped?: true;
}

export interface SessionSummary {
	reviewed: number;
	counts: GradeCounts;
	done: boolean;
	dropped?: true;
}

export function startSession<T extends { key: string }>(items: T[]): Session<T> {
	return { queue: items, counts: { again: 0, hard: 0, good: 0, easy: 0 } };
}

export function currentItem<T extends { key: string }>(session: Session<T>): T | undefined {
	return session.queue[0];
}

/** Grades the current item; `nextDueAt` is when the scheduler wants it again. */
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
		...session,
		queue: repeat ? [...rest, head] : rest,
		counts: { ...session.counts, [grade]: session.counts[grade] + 1 }
	};
}

/** Drops the current item without grading it, for one that was suspended. */
export function removeCurrent<T extends { key: string }>(session: Session<T>): Session<T> {
	return { ...session, queue: session.queue.slice(1), dropped: true };
}

export function summary<T extends { key: string }>(session: Session<T>): SessionSummary {
	const { counts, dropped } = session;
	return {
		reviewed: counts.again + counts.hard + counts.good + counts.easy,
		counts,
		done: session.queue.length === 0,
		dropped
	};
}

/** Drops the `dropped` keys, then appends each addition that is neither queued nor dropped. */
export function replaceItems<T extends { key: string }>(
	session: Session<T>,
	dropped: string[],
	additions: T[]
): Session<T> {
	const gone = new Set(dropped);
	const kept = session.queue.filter(({ key }) => !gone.has(key));
	const queued = new Set(kept.map(({ key }) => key));
	const added = additions.filter(({ key }) => !gone.has(key) && !queued.has(key));
	return {
		...session,
		queue: [...kept, ...added],
		dropped: dropped.length > 0 || session.dropped
	};
}
