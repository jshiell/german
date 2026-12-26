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

async function readBody(request: IncomingMessage): Promise<Buffer> {
	const chunks: Buffer[] = [];
	for await (const chunk of request) chunks.push(chunk as Buffer);
	return Buffer.concat(chunks);
}

/** 16 characters of Crockford's base 32, as the app sends them. */
const BEARER = /^Bearer ([0-9A-HJKMNP-TV-Z]{16})$/;

const hashOf = (text: string | Buffer) => createHash('sha256').update(text).digest('hex');

/** Named by the code's hash, so that the files do not give the codes away. */
function fileFor(dir: string, code: string): string {
	return join(dir, hashOf(code));
}

/** Keeps one document per code in `dir`. */
export function createSyncHandler({ dir }: { dir: string }) {
	return async (request: IncomingMessage, response: ServerResponse) => {
		response.setHeader('Sync-Service', '1');
		response.setHeader('Cache-Control', 'no-store');

		const code = BEARER.exec(request.headers.authorization ?? '')?.[1];
		if (code === undefined) {
			response.writeHead(401).end();
			return;
		}
		const file = fileFor(dir, code);

		if (request.method === 'PUT') {
			const body = await readBody(request);
			// Nothing is awaited from here on, so that two sends cannot both see the same base.
			const stored = read(file);
			if (request.headers['sync-base'] !== (stored === null ? 'none' : hashOf(stored))) {
				response.writeHead(409).end();
				return;
			}
			write(file, body);
			response.writeHead(204).end();
			return;
		}

		const stored = read(file);
		if (stored === null) {
			response.writeHead(404).end();
			return;
		}
		if (request.headers['sync-have'] === hashOf(stored)) {
			response.writeHead(204).end();
			return;
		}
		response.writeHead(200, { 'Content-Type': 'application/json' }).end(stored);
	};
}
