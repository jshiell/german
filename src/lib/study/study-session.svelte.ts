import { getProgressStore } from '#lib/progress/browser.ts';
import type { ProgressRecord, ReviewLogEntry } from '#lib/progress/schema.ts';
import type { ProgressStore } from '#lib/progress/store.ts';
import { startSession, type Session } from '#lib/flashcards/session.ts';
import { createScheduler, type Scheduler } from '#lib/scheduling/scheduler.ts';
import {
	extraToday,
	grantMore,
	moreAvailable as stepAddsItems
} from '#lib/scheduling/allowance.ts';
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
	/** New items added per "more" request; leave out where asking for more makes no sense. */
	step?: number;
	clock?: Clock;
}

/**
 * The store, scheduler and session state a study page shares with the others.
 * Nothing opens when it is created: the page calls `start()` from `onMount`.
 */
export function createStudySession<T extends { key: string }>(options: StudySessionOptions<T>) {
	const { queueFor, openStore = getProgressStore, makeScheduler = createScheduler } = options;
	const clock = options.clock ?? systemClock;
	const extraFor = (stored: Parameters<typeof extraToday>[0], now: number) =>
		options.step === undefined ? 0 : extraToday(stored, now)[options.kind];

	let session = $state<Session<T> | null>(null);
	let records = $state.raw<ProgressRecord[]>([]);
	let morePending = $state(false);
	let canAskForMore = $state(false);
	let storeError = $state<string | null>(null);
	let store: ProgressStore | undefined;
	let scheduler: Scheduler | undefined;

	/** Builds a fresh session from what is stored. */
	async function load() {
		if (!store) return;
		const [storedRecords, log, stored] = await Promise.all([
			store.listRecords(),
			store.listReviewLog(),
			store.getAllowance()
		]);
		const now = clock.now();
		const queueWith = (extra: number) => queueFor({ records: storedRecords, log, now, extra });
		const extra = extraFor(stored, now);
		records = storedRecords;
		canAskForMore = options.step !== undefined && stepAddsItems(queueWith, extra, options.step);
		session = startSession(queueWith(extra));
	}

	function fail(error: unknown) {
		storeError = error instanceof Error ? error.message : String(error);
	}

	/** Adds one step to today’s allowance and rebuilds the session. */
	async function more() {
		const step = options.step;
		if (!store || step === undefined || morePending) return;
		morePending = true;
		try {
			const stored = await store.getAllowance();
			await store.setAllowance(grantMore(stored, options.kind, step, clock.now()));
			await load();
		} catch (error) {
			fail(error);
		} finally {
			morePending = false;
		}
	}

	async function start() {
		try {
			store = await openStore();
			scheduler = await makeScheduler();
			await load();
		} catch (error) {
			fail(error);
		}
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
		get moreAvailable() {
			return canAskForMore;
		},
		get morePending() {
			return morePending;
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
		start,
		fail,
		more
	};
}
