import { createHash } from 'node:crypto';
import { closeSync, fsyncSync, openSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';

/** The stored document, or null if there is none. */
function read(file: string): Buffer | null {
	try {
		return readFileSync(file);
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
		throw error;
	}
}

/** Replaces the file whole, so that a power cut leaves the old text or the new. */
function write(file: string, body: Buffer) {
	const temporary = `${file}.tmp`;
	const descriptor = openSync(temporary, 'w');
	try {
		writeFileSync(descriptor, body);
		fsyncSync(descriptor);
	} finally {
		closeSync(descriptor);
	}
	renameSync(temporary, file);
}

/** The body, or null if it is over `limit` bytes. All of it is read, so that the answer arrives. */
async function readBody(request: IncomingMessage, limit: number): Promise<Buffer | null> {
	const chunks: Buffer[] = [];
	let size = 0;
	for await (const chunk of request) {
		size += (chunk as Buffer).length;
		if (size <= limit) chunks.push(chunk as Buffer);
	}
	return size <= limit ? Buffer.concat(chunks) : null;
}

function isJson(body: Buffer): boolean {
	try {
		JSON.parse(body.toString());
		return true;
	} catch {
		return false;
	}
}

/** 16 characters of Crockford's base 32, as the app sends them. */
const BEARER = /^Bearer ([0-9A-HJKMNP-TV-Z]{16})$/;

const hashOf = (text: string | Buffer) => createHash('sha256').update(text).digest('hex');

/** Named by the code's hash, so that the files do not give the codes away. */
function fileFor(dir: string, code: string): string {
	return join(dir, hashOf(code));
}

/** Keeps one document per code in `dir`. */
export function createSyncHandler({
	dir,
	limit = 32 * 1024 * 1024
}: {
	dir: string;
	limit?: number;
}) {
	async function handle(request: IncomingMessage, response: ServerResponse) {
		const answer = (status: number) => void response.writeHead(status).end();
		if (request.url === '/health') return answer(200);
		if (request.url !== '/sync') return answer(404);
		if (request.method !== 'GET' && request.method !== 'PUT') return answer(405);

		const code = BEARER.exec(request.headers.authorization ?? '')?.[1];
		if (code === undefined) return answer(401);
		const file = fileFor(dir, code);

		if (request.method === 'PUT') {
			const body = await readBody(request, limit);
			if (body === null) return answer(413);
			if (!isJson(body)) return answer(400);
			// Nothing is awaited from here on, so that two sends cannot both see the same base.
			const stored = read(file);
			if (request.headers['sync-base'] !== (stored === null ? 'none' : hashOf(stored))) {
				return answer(409);
			}
			write(file, body);
			return answer(204);
		}

		const stored = read(file);
		if (stored === null) return answer(404);
		if (request.headers['sync-have'] === hashOf(stored)) return answer(204);
		response.writeHead(200, { 'Content-Type': 'application/json' }).end(stored);
	}

	return (request: IncomingMessage, response: ServerResponse) => {
		response.setHeader('Sync-Service', '1');
		response.setHeader('Cache-Control', 'no-store');
		// A rejection left alone would end the process. The error holds no code or document.
		handle(request, response).catch((error) => {
			console.error(error);
			if (!response.headersSent) response.writeHead(500);
			response.end();
		});
	};
}
