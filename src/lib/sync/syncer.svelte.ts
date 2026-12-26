import { errorMessage } from '#lib/error-message.ts';
import type { ProgressStore } from '#lib/progress/store.ts';
import { newCode, readCode } from '#lib/sync/code.ts';
import { syncOnce } from '#lib/sync/exchange.ts';
import { type Clock, systemClock } from '#lib/time/clock.ts';

/** How long after the last change a sync follows, so that one does not run between two cards. */
const QUIET = 30_000;

/** Decides when this device syncs. One sync runs at a time. */
export function createSyncer({
	getStore,
	sync = syncOnce,
	clock = systemClock
}: {
	getStore: () => Promise<ProgressStore>;
	sync?: typeof syncOnce;
	clock?: Clock;
}) {
	let code = $state<string | null>(null);
	let lastSyncAt = $state<number | null>(null);
	let error = $state<string | null>(null);
	let listeners: (() => void)[] = [];

	let timer: ReturnType<typeof setTimeout> | undefined;
	let running: Promise<void> | undefined;
	let again = false;
	/** The begin or join under way, which stopping cancels: it has no stored code to compare. */
	let pairing: AbortController | undefined;

	const notify = () => {
		for (const listener of listeners) listener();
	};
	const toServer: typeof fetch = (input, init) => globalThis.fetch(input, init);

	/** Records a successful sync; the sync stands even if its time cannot be stored. */
	async function succeeded(store: ProgressStore, synced: string) {
		error = null;
		lastSyncAt = clock.now();
		await store.setLastSyncAt(lastSyncAt, synced).catch(() => {});
	}

	async function once() {
		const store = await getStore();
		// Read for each sync: another tab may have started or stopped syncing.
		const stored = await store.getSyncCode();
		// Stopped in another tab: what failed before no longer matters. A failed join stays.
		if (stored === null && code !== null) error = null;
		code = stored;
		if (stored === null) return;
		const result = await sync({ store, code: stored, fetch: toServer });
		if (result.merged) notify();
		// Syncing may have been stopped meanwhile, and then there is nothing to report.
		if ((await store.getSyncCode()) !== stored) return;
		if (result.error === null) await succeeded(store, stored);
		else error = result.error;
	}

	async function run() {
		do {
			again = false;
			await once().catch((cause) => {
				error = errorMessage(cause);
			});
		} while (again);
	}

	/** Syncs at once; asked during a sync, it syncs once more when that one is done. */
	function now(): Promise<void> {
		clearTimeout(timer);
		if (running) {
			again = true;
			return running;
		}
		running = run().finally(() => {
			running = undefined;
		});
		return running;
	}

	/** A first sync under `chosen`, which is stored only if that succeeds. */
	async function pair(chosen: string, joining: boolean) {
		pairing?.abort();
		const { signal } = (pairing = new AbortController());
		error = null;
		try {
			const store = await getStore();
			const result = await sync({ store, code: chosen, fetch: toServer, joining, signal });
			if (result.merged) notify();
			if (signal.aborted) return;
			if (result.error !== null) {
				error = result.error;
			} else if (await store.setSyncCode(chosen)) {
				code = chosen;
				await succeeded(store, chosen);
			} else {
				// Another tab started syncing meanwhile: theirs is the code.
				code = await store.getSyncCode();
			}
		} catch (cause) {
			error = errorMessage(cause);
		}
	}

	return {
		/** Starts syncing under a new code. */
		begin: () => pair(newCode(), false),
		/** Starts syncing under a code from another device. */
		async join(text: string) {
			const typed = readCode(text);
			if (typed === null) error = 'That is not a sync code.';
			else await pair(typed, true);
		},
		async stop() {
			pairing?.abort();
			clearTimeout(timer);
			await (await getStore()).clearSyncCode();
			code = lastSyncAt = error = null;
		},
		get code() {
			return code;
		},
		get lastSyncAt() {
			return lastSyncAt;
		},
		get error() {
			return error;
		},
		/** Reads what is stored, for the page that shows it. */
		async load() {
			const store = await getStore();
			code = await store.getSyncCode();
			lastSyncAt = await store.getLastSyncAt();
			// With syncing off, a failure is of an attempt made before the page was left.
			if (code === null) error = null;
		},
		/** Runs `listener` whenever a sync brings something in. Returns how to remove it. */
		onMerged(listener: () => void) {
			listeners = [...listeners, listener];
			return () => {
				listeners = listeners.filter((other) => other !== listener);
			};
		},
		now,
		/** Something was written here; it is sent once things are quiet. */
		changed() {
			clearTimeout(timer);
			timer = setTimeout(now, QUIET);
		}
	};
}
