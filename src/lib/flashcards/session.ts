import type { FlashCard } from '#lib/flashcards/cards.ts';
import type { GradeName } from '#lib/scheduling/scheduler.ts';

/** A card due sooner than this after grading comes round again in the same session. */
export const SESSION_REPEAT_WINDOW_MS = 20 * 60_000;

export interface Session {
	queue: readonly FlashCard[];
}

export function startSession(cards: FlashCard[]): Session {
	return { queue: cards };
}

export function currentCard(session: Session): FlashCard | undefined {
	return session.queue[0];
}

/** Grades the current card; `nextDueAt` is when the scheduler wants it again. */
export function answer(
	session: Session,
	_grade: GradeName,
	nextDueAt: number,
	now: number
): Session {
	const [head, ...rest] = session.queue;
	if (!head) return session;
	const repeat = nextDueAt - now <= SESSION_REPEAT_WINDOW_MS;
	return { queue: repeat ? [...rest, head] : rest };
}
