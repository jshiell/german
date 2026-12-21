import { getProgressStore } from '#lib/progress/browser.ts';
import type { ProgressRecord, ReviewLogEntry } from '#lib/progress/schema.ts';
import type { ProgressStore } from '#lib/progress/store.ts';
import { startSession, type Session } from '#lib/flashcards/session.ts';
import { createScheduler, type Scheduler } from '#lib/scheduling/scheduler.ts';
import { systemClock, type Clock } from '#lib/time/clock.ts';

export interface StudySessionOptions<T extends { key: string }> {
	kind: 'cards' | 'points';
	queueFor: (input: {
		records: ProgressRecord[];
		log: ReviewLogEntry[];
		now: number;
		extra: number;
	}) => T[];
	openStore?: () => Promise<ProgressStore>;
	makeScheduler?: () => Promise<Scheduler>;
	clock?: Clock;
}

/**
 * The store, scheduler and session state a study page shares with the others.
 * Nothing opens when it is created: the page calls `start()` from `onMount`.
 */
export function createStudySession<T extends { key: string }>(options: StudySessionOptions<T>) {
	const { queueFor, openStore = getProgressStore, makeScheduler = createScheduler } = options;
	const clock = options.clock ?? systemClock;

	let session = $state<Session<T> | null>(null);
	let records = $state.raw<ProgressRecord[]>([]);
	const storeError = $state<string | null>(null);
	let store: ProgressStore | undefined;
	let scheduler: Scheduler | undefined;

	/** Builds a fresh session from what is stored. */
	async function load() {
		if (!store) return;
		const [storedRecords, log] = await Promise.all([store.listRecords(), store.listReviewLog()]);
		records = storedRecords;
		session = startSession(queueFor({ records: storedRecords, log, now: clock.now(), extra: 0 }));
	}

	async function start() {
		store = await openStore();
		scheduler = await makeScheduler();
		await load();
	}

	return {
		get session() {
			return session;
		},
		set session(next: Session<T> | null) {
			session = next;
		},
		get records() {
			return records;
		},
		get store() {
			return store;
		},
		get scheduler() {
			return scheduler;
		},
		get storeError() {
			return storeError;
		},
		start
	};
}
