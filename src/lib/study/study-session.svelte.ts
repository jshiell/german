import { getProgressStore } from '#lib/progress/browser.ts';
import type { ProgressRecord, ReviewLogEntry } from '#lib/progress/schema.ts';
import type { ProgressStore } from '#lib/progress/store.ts';
import {
	answer,
	currentItem,
	removeCurrent,
	startSession,
	type Session
} from '#lib/study/session.ts';
import { createScheduler, type GradeName, type Scheduler } from '#lib/scheduling/scheduler.ts';
import {
	extraToday,
	grantMore,
	moreAvailable as stepAddsItems
} from '#lib/scheduling/allowance.ts';
import { systemClock, type Clock } from '#lib/time/clock.ts';

export interface StudySessionOptions<T extends { key: string }, R extends { dueAt: number }> {
	kind: 'cards' | 'points';
	queueFor: (input: {
		records: ProgressRecord[];
		log: ReviewLogEntry[];
		now: number;
		extra: number;
	}) => T[];
	/** Saves one graded item and returns when it is next due. */
	review?: (input: {
		store: ProgressStore;
		scheduler: Scheduler;
		item: T;
		grade: GradeName;
		now: number;
	}) => Promise<R>;
	/** Saves one item as suspended; leave out where items cannot be suspended. */
	suspend?: (input: { store: ProgressStore; item: T; now: number }) => Promise<void>;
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
export function createStudySession<
	T extends { key: string },
	R extends { dueAt: number } = { dueAt: number }
>(options: StudySessionOptions<T, R>) {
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
	/** The session as it will be after the item just saved; `advance()` makes it current. */
	let kept: Session<T> | undefined;
	let saving = false;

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

	/** Saves a grade for the current item. The item stays current until `advance()`. */
	async function grade(name: GradeName): Promise<R | undefined> {
		const item = session ? currentItem(session) : undefined;
		if (saving || kept || !session || !item || !store || !scheduler || !options.review)
			return undefined;
		saving = true;
		try {
			const now = clock.now();
			const saved = await options.review({ store, scheduler, item, grade: name, now });
			kept = answer(session, name, saved.dueAt, now);
			return saved;
		} catch (error) {
			fail(error);
			return undefined;
		} finally {
			saving = false;
		}
	}

	/** Suspends the current item, which `advance()` then drops. Returns whether it did. */
	async function suspend(): Promise<boolean> {
		const item = session ? currentItem(session) : undefined;
		if (saving || kept || !session || !item || !store || !options.suspend) return false;
		saving = true;
		try {
			await options.suspend({ store, item, now: clock.now() });
			kept = removeCurrent(session);
			return true;
		} catch (error) {
			fail(error);
			return false;
		} finally {
			saving = false;
		}
	}

	function advance() {
		if (!kept) return;
		session = kept;
		kept = undefined;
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
		grade,
		suspend,
		advance,
		more
	};
}
