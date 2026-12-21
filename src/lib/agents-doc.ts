const PATH_TOKEN = /^[\w@.#$/[\]+-]+\.(ts|svelte|json|md|toml|css)$/;

/** File paths named in backticks, deduplicated, with `#lib/` resolved to `src/lib/`. */
export function agentsPaths(text: string): string[] {
	const tokens = [...text.matchAll(/`([^`\n]+)`/g)].map((match) => match[1] ?? '');
	const paths = tokens
		.filter((token) => PATH_TOKEN.test(token))
		.map((token) => token.replace(/^#lib\//, 'src/lib/'));
	return [...new Set(paths)];
}
