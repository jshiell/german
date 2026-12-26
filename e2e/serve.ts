import { createServer, type RequestListener } from 'node:http';
import type { AddressInfo } from 'node:net';
import sirv from 'sirv';

/**
 * Serves a built site from its own port, so that a spec can take the server away or change the
 * files. `dev` makes `sirv` read them on each request. `sync`, if given, answers `/sync`.
 */
export async function serve(dir: string, sync?: RequestListener) {
	const handle = sirv(dir, { dev: true, single: '200.html' });
	const server = createServer((request, response) => {
		if (sync && request.url === '/sync') sync(request, response);
		else handle(request, response);
	});
	await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
	const { port } = server.address() as AddressInfo;
	return {
		url: `http://127.0.0.1:${port}`,
		stop: () =>
			new Promise<void>((resolve) => {
				server.close(() => resolve());
				server.closeAllConnections();
			})
	};
}
