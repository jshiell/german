const PATH_TOKEN = /^[\w@.#$/[\]+-]+\.(ts|svelte|json|md|toml|css)$/;

/**
 * Paths no repo file matches. A path matches a file it equals or ends, on a `/` boundary.
 * A bare name must match exactly one file: several matches prove nothing.
 */
export function unresolvedPaths(paths: string[], files: string[]): string[] {
	const matches = (path: string) =>
		files.filter((file) => file === path || file.endsWith(`/${path}`)).length;
	return paths.filter((path) => (path.includes('/') ? matches(path) === 0 : matches(path) !== 1));
}

/** File paths named in backticks, deduplicated, with `#lib/` resolved to `src/lib/`. */
export function agentsPaths(text: string): string[] {
	const tokens = [...text.matchAll(/`([^`\n]+)`/g)].map((match) => match[1] ?? '');
	const paths = tokens
		.filter((token) => PATH_TOKEN.test(token))
		.map((token) => token.replace(/^#lib\//, 'src/lib/'));
	return [...new Set(paths)];
}
