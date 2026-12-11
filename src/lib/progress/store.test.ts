import 'fake-indexeddb/auto';
import { randomUUID } from 'node:crypto';
import { openProgressStore } from '#lib/progress/idb-store.ts';
import { runProgressStoreContract } from '#lib/progress/store.contract.ts';

runProgressStoreContract('IndexedDB store', () => {
	const name = `progress-${randomUUID()}`;
	return { open: () => openProgressStore({ name }) };
});
