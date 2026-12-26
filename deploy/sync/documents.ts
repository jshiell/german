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

/** Keeps one document per code in `dir`. */
export function createSyncHandler({ dir }: { dir: string }) {
	return async (request: IncomingMessage, response: ServerResponse) => {
		const code = request.headers.authorization?.replace(/^Bearer /, '') ?? '';
		const file = join(dir, code);

		if (request.method === 'PUT') {
			write(file, await readBody(request));
			response.writeHead(204).end();
			return;
		}

		const stored = read(file);
		if (stored === null) {
			response.writeHead(404).end();
			return;
		}
		response.writeHead(200, { 'Content-Type': 'application/json' }).end(stored);
	};
}
