import { getProgressStore, onProgressWrite } from '#lib/progress/browser.ts';
import { createSyncer } from '#lib/sync/syncer.svelte.ts';

/** This tab's one syncer. It opens the store only when used, so only in the browser. */
export const syncer = createSyncer({ getStore: getProgressStore });

onProgressWrite(() => syncer.changed());
