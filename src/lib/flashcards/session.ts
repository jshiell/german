import type { FlashCard } from '#lib/flashcards/cards.ts';
import type { GradeName } from '#lib/scheduling/scheduler.ts';

/** A card due sooner than this after grading comes round again in the same session. */
export const SESSION_REPEAT_WINDOW_MS = 20 * 60_000;

export type GradeCounts = Record<GradeName, number>;

export interface Session {
	queue: readonly FlashCard[];
	counts: GradeCounts;
}

export interface SessionSummary {
	reviewed: number;
	counts: GradeCounts;
	done: boolean;
}

export function startSession(cards: FlashCard[]): Session {
	return { queue: cards, counts: { again: 0, hard: 0, good: 0, easy: 0 } };
}

export function currentCard(session: Session): FlashCard | undefined {
	return session.queue[0];
}

/** Grades the current card; `nextDueAt` is when the scheduler wants it again. */
export function answer(
	session: Session,
	grade: GradeName,
	nextDueAt: number,
	now: number
): Session {
	const [head, ...rest] = session.queue;
	if (!head) return session;
	const repeat = nextDueAt - now <= SESSION_REPEAT_WINDOW_MS;
	return {
		queue: repeat ? [...rest, head] : rest,
		counts: { ...session.counts, [grade]: session.counts[grade] + 1 }
	};
}

/** Drops the current card without grading it, for a card that was suspended. */
export function removeCurrent(session: Session): Session {
	return { ...session, queue: session.queue.slice(1) };
}

export function summary(session: Session): SessionSummary {
	const { counts } = session;
	return {
		reviewed: counts.again + counts.hard + counts.good + counts.easy,
		counts,
		done: session.queue.length === 0
	};
}
