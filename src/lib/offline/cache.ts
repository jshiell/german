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
