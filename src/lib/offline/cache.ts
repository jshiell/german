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
