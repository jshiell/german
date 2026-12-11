import { openProgressStore } from '#lib/progress/idb-store.ts';
import type { ProgressStore } from '#lib/progress/store.ts';

const DATABASE_NAME = 'german-progress';

let opened: Promise<ProgressStore> | undefined;

// Opens on first use, so it must only be called from the browser (e.g. onMount).
export function getProgressStore(): Promise<ProgressStore> {
	opened ??= openProgressStore({ name: DATABASE_NAME }).catch((error) => {
		opened = undefined;
		throw error;
	});
	return opened;
}
