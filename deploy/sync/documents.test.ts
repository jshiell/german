import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createSyncHandler } from './documents.ts';

const CODE = '0123456789ABCDEF';

let dir: string;
const stops: (() => Promise<void>)[] = [];

beforeEach(async () => {
	dir = await mkdtemp(join(tmpdir(), 'sync-'));
});

afterEach(async () => {
	await Promise.all(stops.splice(0).map((stop) => stop()));
	await rm(dir, { recursive: true, force: true });
});

/** A server over `dir`, and a way to ask it for `/sync` with a code. */
async function start() {
	const server = createServer(createSyncHandler({ dir }));
	await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
	stops.push(
		() =>
			new Promise((resolve) => {
				server.close(() => resolve());
				server.closeAllConnections();
			})
	);
	const { port } = server.address() as AddressInfo;
	const url = `http://127.0.0.1:${port}`;
	return {
		get: (code: string, headers: Record<string, string> = {}) =>
			fetch(`${url}/sync`, { headers: { Authorization: `Bearer ${code}`, ...headers } }),
		put: (code: string, body: string, base: string) =>
			fetch(`${url}/sync`, {
				method: 'PUT',
				headers: { Authorization: `Bearer ${code}`, 'Sync-Base': base },
				body
			})
	};
}

describe('a stored document', () => {
	it('is returned, also by a new server on the same directory', async () => {
		const text = '{"greeting":"Grüße"}';
		const first = await start();

		const stored = await first.put(CODE, text, 'none');

		expect(stored.status).toBe(204);
		expect(await (await first.get(CODE)).text()).toBe(text);
		expect(await (await (await start()).get(CODE)).text()).toBe(text);
	});

	it('is not found under another code', async () => {
		const server = await start();
		await server.put(CODE, '{}', 'none');

		expect((await server.get('FEDCBA9876543210')).status).toBe(404);
	});
});
