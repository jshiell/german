import type { ProgressStore } from '#lib/progress/store.ts';
import { syncOnce } from '#lib/sync/exchange.ts';

/** How long after the last change a sync follows, so that one does not run between two cards. */
const QUIET = 30_000;

/** Decides when this device syncs. One sync runs at a time. */
export function createSyncer({
	getStore,
	sync = syncOnce
}: {
	getStore: () => Promise<ProgressStore>;
	sync?: typeof syncOnce;
}) {
	let timer: ReturnType<typeof setTimeout> | undefined;
	let running: Promise<void> | undefined;
	let again = false;

	async function once() {
		const store = await getStore();
		// Read for each sync: another tab may have started or stopped syncing.
		const code = await store.getSyncCode();
		if (code === null) return;
		await sync({ store, code, fetch: (input, init) => globalThis.fetch(input, init) });
	}

	async function run() {
		do {
			again = false;
			await once();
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

	return {
		now,
		/** Something was written here; it is sent once things are quiet. */
		changed() {
			clearTimeout(timer);
			timer = setTimeout(now, QUIET);
		}
	};
}
