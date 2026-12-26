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
	/** The code is not stored yet, and was typed in: there has to be a document under it. */
	joining?: boolean;
	/** How long each request may take, in milliseconds. */
	timeout?: number;
	/** Gives the sync up: nothing is merged once it is aborted. */
	signal?: AbortSignal;
}

/** So that a server that never answers does not block later syncs. */
const TIMEOUT = 20_000;

const ATTEMPTS = 5;

/** Sends a request, and gives the answer if it is one of those `expected` of the service. */
async function ask(
	{ fetch, timeout = TIMEOUT, signal: cancelled }: SyncInput,
	init: RequestInit,
	expected: number[]
): Promise<{ status: number; text: string }> {
	const limit = AbortSignal.timeout(timeout);
	const signal = cancelled ? AbortSignal.any([limit, cancelled]) : limit;
	/** The network's own errors, in the app's words. */
	const reaching = <T>(promise: Promise<T>) =>
		promise.catch(() => {
			throw new Error(
				limit.aborted ? 'The server did not answer in time.' : 'The server could not be reached.'
			);
		});
	const response = await reaching(fetch('/sync', { ...init, signal }));
	const { status } = response;
	// A proxy in front of the service answers these two itself, without the header.
	if (status === 413) throw new Error('The progress is too large for the server.');
	if (status === 502) throw new Error('The sync service is not answering (502).');
	// Any other host of the app answers an unknown path with the app itself.
	if (!response.headers.has('Sync-Service')) throw new Error('This site has no sync service.');
	if (!expected.includes(status)) {
		throw new Error(`The server answered with an error (${status}).`);
	}
	return { status, text: await reaching(response.text()) };
}

/** The name the service gives a document: the SHA-256 of its text. */
async function hashOf(text: string): Promise<string> {
	if (!globalThis.crypto?.subtle) throw new Error('Syncing needs HTTPS.');
	const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
	return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Brings the store and the server to the same document. False if the server's changed between the
 * fetch and the send, so that it has to be done again.
 */
async function exchange(input: SyncInput, result: { merged: boolean }): Promise<boolean> {
	const { store, code, joining = false } = input;
	const Authorization = `Bearer ${code}`;
	let text = serialise(await store.syncDocument());
	const response = await ask(
		input,
		{ headers: { Authorization, 'Sync-Have': await hashOf(text) } },
		[200, 204, 404]
	);
	if (response.status === 204) return true;

	if (response.status === 404 && joining) throw new Error('No progress is stored under this code.');

	let base = 'none';
	if (response.status !== 404) {
		const theirs = response.text;
		const remote = parseDocument(theirs);
		if (!remote.ok) throw new Error(remote.error);
		if (input.signal?.aborted) return true;
		const mergedDocument = await store.mergeDocument(remote.document, joining ? null : code);
		// The code is no longer this one: syncing was stopped meanwhile.
		if (mergedDocument === null) return true;
		result.merged ||= mergedDocument.changed;
		text = serialise(mergedDocument.document);
		if (text === theirs) return true;
		base = await hashOf(theirs);
	}
	const sent = await ask(
		input,
		{ method: 'PUT', headers: { Authorization, 'Sync-Base': base }, body: text },
		[204, 409]
	);
	return sent.status !== 409;
}

/** One sync. It does not throw: what went wrong is in `error`. */
export async function syncOnce(input: SyncInput): Promise<SyncResult> {
	const result = { merged: false };
	try {
		for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
			if (await exchange(input, result)) return { ...result, error: null };
		}
		return { ...result, error: 'The progress on the server kept changing. Try again.' };
	} catch (error) {
		return { ...result, error: errorMessage(error) };
	}
}
