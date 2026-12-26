import { errorMessage } from '#lib/error-message.ts';
import type { ProgressStore } from '#lib/progress/store.ts';
import { parseDocument, serialise } from '#lib/sync/document.ts';

export interface SyncResult {
	/** Whether anything came in from the server. */
	merged: boolean;
	error: string | null;
}

interface SyncInput {
	store: ProgressStore;
	code: string;
	fetch: typeof fetch;
}

/** The name the service gives a document: the SHA-256 of its text. */
async function hashOf(text: string): Promise<string> {
	const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
	return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Brings the store and the server to the same document. */
async function exchange(
	{ store, code, fetch }: SyncInput,
	result: { merged: boolean }
): Promise<void> {
	const Authorization = `Bearer ${code}`;
	let text = serialise(await store.syncDocument());
	const response = await fetch('/sync', {
		headers: { Authorization, 'Sync-Have': await hashOf(text) }
	});
	if (response.status === 204) return;

	let base = 'none';
	if (response.status !== 404) {
		const theirs = await response.text();
		const remote = parseDocument(theirs);
		if (!remote.ok) throw new Error(remote.error);
		const mergedDocument = await store.mergeDocument(remote.document, code);
		// The code is no longer this one: syncing was stopped meanwhile.
		if (mergedDocument === null) return;
		result.merged ||= mergedDocument.changed;
		text = serialise(mergedDocument.document);
		if (text === theirs) return;
		base = await hashOf(theirs);
	}
	await fetch('/sync', {
		method: 'PUT',
		headers: { Authorization, 'Sync-Base': base },
		body: text
	});
}

/** One sync. It does not throw: what went wrong is in `error`. */
export async function syncOnce(input: SyncInput): Promise<SyncResult> {
	const result = { merged: false };
	try {
		await exchange(input, result);
		return { ...result, error: null };
	} catch (error) {
		return { ...result, error: errorMessage(error) };
	}
}
