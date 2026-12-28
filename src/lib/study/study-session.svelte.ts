import { errorMessage } from '#lib/error-message.ts';
import { getProgressStore } from '#lib/progress/browser.ts';
import type { ProgressRecord, ReviewLogEntry } from '#lib/progress/schema.ts';
import type { ProgressStore } from '#lib/progress/store.ts';
import {
	answer,
	currentItem,
	removeCurrent,
	replaceItems,
	startSession,
	type Session
} from '#lib/study/session.ts';
import { isNewSchedule } from '#lib/scheduling/queue.ts';
import { createScheduler, type GradeName, type Scheduler } from '#lib/scheduling/scheduler.ts';
import {
	extraToday,
	grantMore,
	moreAvailable as stepAddsItems
} from '#lib/scheduling/allowance.ts';
import { systemClock, type Clock } from '#lib/time/clock.ts';

export interface StudySessionOptions<T extends { key: string }, R extends { dueAt: number }> {
	/** Whose allowance applies; leave out for a session that has none. */
	kind?: 'cards' | 'points';
	queueFor: (input: {
		records: ProgressRecord[];
		log: ReviewLogEntry[];
		now: number;
		extra: number;
		/** The daily limit for `kind`; absent with no kind. */
		newPerDay?: number;
	}) => T[];
	/** Takes one grade, saving it if the session saves, and returns when the item is next due. */
	review?: (input: {
		store: ProgressStore;
		scheduler: Scheduler;
		item: T;
		grade: GradeName;
		now: number;
	}) => Promise<R>;
	/** Saves one item as suspended; leave out where items cannot be suspended. */
	suspend?: (input: { store: ProgressStore; item: T; now: number }) => Promise<void>;
	/** Marks the item, and any that go with it, as known; returns the keys to drop. */
	markKnown?: (input: {
		store: ProgressStore;
		scheduler: Scheduler;
		item: T;
		now: number;
	}) => Promise<string[]>;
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
	/** The kind and step of "more"; absent when the session has no allowance to extend. */
	const moreBy = () => {
		const { kind, step } = options;
		return kind === undefined || step === undefined ? undefined : { kind, step };
	};

	let session = $state<Session<T> | null>(null);
	let records = $state.raw<ProgressRecord[]>([]);
	/** Keys graded since the last load, which `records` does not yet show. */
	let graded = $state.raw<readonly string[]>([]);
	let morePending = $state(false);
	let canAskForMore = $state(false);
	/** A load that failed, which leaves nothing to study. */
	let storeError = $state<string | null>(null);
	/** A save that failed: the item stays, so it can be tried again. */
	let saveError = $state<string | null>(null);
	let store: ProgressStore | undefined;
	let scheduler: Scheduler | undefined;
	/** The session as it will be after the item just saved; `advance()` makes it current. */
	let kept: Session<T> | undefined;
	let saving = false;

	/** What is stored now, and the queue it gives for any amount of extra allowance. */
	async function read(from: ProgressStore) {
		const [storedRecords, log, stored, limits] = await Promise.all([
			from.listRecords(),
			from.listReviewLog(),
			from.getAllowance(),
			from.getLimits()
		]);
		const now = clock.now();
		const newPerDay = options.kind && limits[options.kind];
		const queueWith = (extra: number) =>
			queueFor({ records: storedRecords, log, now, extra, newPerDay });
		const offer = moreBy();
		const extra = offer ? extraToday(stored, now)[offer.kind] : 0;
		return { storedRecords, queueWith, extra, offer };
	}

	/** Builds a fresh session from what is stored. */
	async function load() {
		if (!store) return;
		const { storedRecords, queueWith, extra, offer } = await read(store);
		records = storedRecords;
		graded = [];
		canAskForMore = offer !== undefined && stepAddsItems(queueWith, extra, offer.step);
		session = startSession(queueWith(extra));
	}

	function fail(error: unknown) {
		storeError = errorMessage(error);
	}

	/** Adds one step to today’s allowance and rebuilds the session. */
	async function more() {
		const offer = moreBy();
		if (!store || !offer || morePending) return;
		morePending = true;
		saveError = null;
		try {
			try {
				const stored = await store.getAllowance();
				await store.setAllowance(grantMore(stored, offer.kind, offer.step, clock.now()));
			} catch (error) {
				saveError = errorMessage(error);
				return;
			}
			await load();
		} catch (error) {
			fail(error);
		} finally {
			morePending = false;
		}
	}

	/** Grades the current item through `review`. The item stays current until `advance()`. */
	async function grade(name: GradeName): Promise<R | undefined> {
		const item = session ? currentItem(session) : undefined;
		if (saving || kept || !session || !item || !store || !scheduler || !options.review)
			return undefined;
		saving = true;
		saveError = null;
		try {
			const now = clock.now();
			const saved = await options.review({ store, scheduler, item, grade: name, now });
			kept = answer(session, name, saved.dueAt, now);
			graded = [...graded, item.key];
			return saved;
		} catch (error) {
			saveError = errorMessage(error);
			return undefined;
		} finally {
			saving = false;
		}
	}

	/** Whether the item under `key` has never been graded and is not suspended. */
	function isNew(key: string): boolean {
		const record = records.find((stored) => stored.key === key);
		return !graded.includes(key) && !record?.suspended && isNewSchedule(record?.schedule);
	}

	/** Suspends the current item, which `advance()` then drops. Returns whether it did. */
	async function suspend(): Promise<boolean> {
		const item = session ? currentItem(session) : undefined;
		if (saving || kept || !session || !item || !store || !options.suspend) return false;
		saving = true;
		saveError = null;
		try {
			await options.suspend({ store, item, now: clock.now() });
			kept = removeCurrent(session);
			return true;
		} catch (error) {
			saveError = errorMessage(error);
			return false;
		} finally {
			saving = false;
		}
	}

	/** Marks the current item known, which `advance()` then drops. Returns whether it did. */
	async function markKnown(): Promise<boolean> {
		const item = session ? currentItem(session) : undefined;
		if (saving || kept || !session || !item || !store || !scheduler || !options.markKnown)
			return false;
		saving = true;
		saveError = null;
		try {
			let keys: string[];
			try {
				keys = await options.markKnown({ store, scheduler, item, now: clock.now() });
			} catch (error) {
				saveError = errorMessage(error);
				return false;
			}
			const { storedRecords, queueWith, extra, offer } = await read(store);
			records = storedRecords;
			canAskForMore = offer !== undefined && stepAddsItems(queueWith, extra, offer.step);
			if (keys.length === 0) return false;
			kept = replaceItems(
				session,
				keys,
				queueWith(extra).filter(({ key }) => isNew(key))
			);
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
		get records() {
			return records;
		},
		get moreAvailable() {
			return canAskForMore;
		},
		get morePending() {
			return morePending;
		},
		get storeError() {
			return storeError;
		},
		get saveError() {
			return saveError;
		},
		start,
		fail,
		grade,
		isNew,
		suspend,
		markKnown,
		advance,
		more
	};
}
