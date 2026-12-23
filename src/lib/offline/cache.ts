/** The page served for every navigation: the adapter's fallback in `vite.config.ts`. */
const SHELL = '200.html';

export type BuildFiles = { immutable: { path: string }[]; assets: { path: string }[] };

/** Host settings such as `_redirects`, and dotfiles: a host does not serve them. */
const isHidden = (path: string) => path.split('/').some((part) => /^[._]/.test(part));

export const shellUrl = (worker: string) => new URL(SHELL, worker).href;

/** Every URL the worker stores at install; none under the dev server, which builds no files. */
export function precacheUrls({ immutable, assets }: BuildFiles, worker: string): string[] {
	if (immutable.length === 0) return [];
	const paths = [
		...immutable.map(({ path }) => path),
		...assets.map(({ path }) => path).filter((path) => !isHidden(path))
	];
	return [...new Set([...paths.map((path) => new URL(path, worker).href), shellUrl(worker)])];
}

/** Build files under `immutable` are named after their content; anything else may be stale. */
export const httpCacheMode = (url: string): 'default' | 'reload' =>
	url.includes('/_app/immutable/') ? 'default' : 'reload';

/**
 * The response to store for a precached URL. It throws, so the install fails as a whole, for a
 * file that did not load, a rewrite rule's page in place of a file, or a shell from another deploy.
 */
export async function responseToStore(
	url: string,
	response: Response,
	version: string
): Promise<Response> {
	const refuse = (why: string) => new Error(`${url} ${why}`);
	if (!response.ok) throw refuse(`answered ${response.status}`);
	const isShell = url.endsWith(`/${SHELL}`);
	if (!isShell && response.headers.get('content-type')?.startsWith('text/html'))
		throw refuse('is a page, not the file');
	const body = await response.blob();
	if (isShell && !(await body.text()).includes(`version: "${version}"`))
		throw refuse('is from another version');
	// A copy drops the redirected flag, which would stop it answering a navigation.
	return new Response(body, response);
}

const PREFIX = 'german-';

export const cacheName = (version: string) => `${PREFIX}${version}`;

/** This app's caches from other versions. */
export const staleCaches = (names: string[], current: string) =>
	names.filter((name) => name.startsWith(PREFIX) && name !== current);

export interface Sources {
	worker: string;
	version: string;
	precached: ReadonlySet<string>;
	/** Looks in this version's cache only. */
	match: (url: string) => Promise<Response | undefined>;
	fetch: () => Promise<Response>;
}

/** The worker's response to a request, or nothing to leave the request to the browser. */
export function answer(
	{ method, url, mode }: { method: string; url: string; mode: string },
	{ worker, version, precached, match, fetch }: Sources
): Promise<Response> | undefined {
	if (method !== 'GET' || new URL(url).origin !== new URL(worker).origin) return;
	const stored = async (key: string) => (await match(key)) ?? fetch();
	if (precached.has(url)) return stored(url);
	// Kit compares this with the page's version and reloads on a difference. The cached shell is
	// this worker's version, so the server's newer answer would reload it for ever.
	if (url === new URL('_app/version.json', worker).href)
		return Promise.resolve(Response.json({ version }));
	if (mode === 'navigate') return stored(shellUrl(worker));
}
