import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readdir, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { type AddressInfo, connect } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createSyncHandler } from './documents.ts';

const CODE = '0123456789ABCDEF';

const hashOf = (text: string) => createHash('sha256').update(text).digest('hex');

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
async function start(options: { limit?: number } = {}) {
	const server = createServer(createSyncHandler({ dir, ...options }));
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
		port,
		request: (init: RequestInit, path = '/sync') => fetch(`${url}${path}`, init),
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

describe('the code', () => {
	it.each([
		['none', undefined],
		['not a bearer token', CODE],
		['too short', 'Bearer 0123456789ABCDE'],
		['too long', 'Bearer 0123456789ABCDEF0'],
		['outside the alphabet', 'Bearer 0123456789ABCDEU'],
		['a path', 'Bearer ../../etc/passwd0']
	])('is refused when it is %s', async (_name, authorization) => {
		const server = await start();

		const response = await server.request({
			headers: authorization === undefined ? {} : { Authorization: authorization }
		});

		expect(response.status).toBe(401);
	});

	it('is in no file name', async () => {
		const server = await start();

		await server.put(CODE, '{}', 'none');

		const names = await readdir(dir);
		expect(names).toHaveLength(1);
		expect(names[0]).not.toContain(CODE);
	});
});

describe('every answer', () => {
	it('says that it is from the sync service and is not to be kept', async () => {
		const server = await start();

		const answers = [
			await server.request({}),
			await server.get(CODE),
			await server.put(CODE, '{}', 'none'),
			await server.get(CODE)
		];

		expect(answers.map((a) => a.status)).toEqual([401, 404, 204, 200]);
		for (const answer of answers) {
			expect(answer.headers.get('Sync-Service')).toBe('1');
			expect(answer.headers.get('Cache-Control')).toBe('no-store');
		}
	});
});

describe('a device that says what it has', () => {
	it('gets nothing when that is what is stored', async () => {
		const server = await start();
		await server.put(CODE, '{"a":"ü"}', 'none');

		const response = await server.get(CODE, { 'Sync-Have': hashOf('{"a":"ü"}') });

		expect(response.status).toBe(204);
		expect(await response.text()).toBe('');
	});

	it('gets the document when it has another', async () => {
		const server = await start();
		await server.put(CODE, '{}', 'none');

		const response = await server.get(CODE, { 'Sync-Have': hashOf('[]') });

		expect(response.status).toBe(200);
		expect(await response.text()).toBe('{}');
	});
});

describe('a send from an out-of-date base', () => {
	it.each([
		['another document', hashOf('[]')],
		['none, over an existing document', 'none']
	])('is refused and changes nothing: %s', async (_name, base) => {
		const server = await start();
		await server.put(CODE, '{}', 'none');

		const response = await server.put(CODE, '{"late":1}', base);

		expect(response.status).toBe(409);
		expect(await (await server.get(CODE)).text()).toBe('{}');
	});

	it('is refused when nothing is stored', async () => {
		const server = await start();

		expect((await server.put(CODE, '{}', hashOf('[]'))).status).toBe(409);
		expect((await server.get(CODE)).status).toBe(404);
	});

	it('replaces the document it was based on', async () => {
		const server = await start();
		await server.put(CODE, '{}', 'none');

		const response = await server.put(CODE, '[1]', hashOf('{}'));

		expect(response.status).toBe(204);
		expect(await (await server.get(CODE)).text()).toBe('[1]');
	});

	it('is one of two sends from the same base', async () => {
		const server = await start();
		await server.put(CODE, '{}', 'none');

		const answers = await Promise.all([
			server.put(CODE, '[1]', hashOf('{}')),
			server.put(CODE, '[2]', hashOf('{}'))
		]);

		expect(answers.map((a) => a.status).sort()).toEqual([204, 409]);
	});
});

describe('a body that is not a document', () => {
	it.each([
		['not JSON', '{"a":', 400],
		['over the limit', JSON.stringify('x'.repeat(100)), 413]
	])('is refused when it is %s, and the stored one stays', async (_name, body, status) => {
		const server = await start({ limit: 50 });
		await server.put(CODE, '{}', 'none');

		const response = await server.put(CODE, body, hashOf('{}'));

		expect(response.status).toBe(status);
		expect(await (await server.get(CODE)).text()).toBe('{}');
	});

	it('is taken when it is exactly the limit', async () => {
		const server = await start({ limit: 4 });

		expect((await server.put(CODE, 'true', 'none')).status).toBe(204);
	});
});

describe('what is not asked for', () => {
	const authorized = { Authorization: `Bearer ${CODE}` };

	it('is a method other than GET and PUT', async () => {
		const server = await start();

		const response = await server.request({ method: 'DELETE', headers: authorized });

		expect(response.status).toBe(405);
	});

	it('is another path', async () => {
		const server = await start();

		expect((await server.request({ headers: authorized }, '/other')).status).toBe(404);
	});

	it('is not the health check, which needs no code', async () => {
		const server = await start();

		expect((await server.request({}, '/health')).status).toBe(200);
	});
});

describe('a failure', () => {
	it('of a send cut off part-way leaves the service up', async () => {
		const server = await start();
		const socket = connect(server.port, '127.0.0.1');
		await new Promise((resolve) => socket.once('connect', resolve));
		socket.write(
			`PUT /sync HTTP/1.1\r\nHost: x\r\nAuthorization: Bearer ${CODE}\r\nContent-Length: 100\r\n\r\n{`
		);
		await new Promise((resolve) => setTimeout(resolve, 50));
		socket.destroy();
		await new Promise((resolve) => setTimeout(resolve, 50));

		expect((await server.request({}, '/health')).status).toBe(200);
	});

	it('to read the stored document answers 500', async () => {
		const server = await start();
		await mkdir(join(dir, hashOf(CODE)));

		expect((await server.get(CODE)).status).toBe(500);
	});
});
