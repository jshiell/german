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

export type DocName = { kind: 'identifier' | 'testid'; name: string };

const CAMEL = /^[A-Za-z_$]*[a-z][A-Z][\w$]*$/;
const SCREAMING = /^[A-Z][A-Z0-9]*(_[A-Z0-9]+)+$/;
const BARE_CALL = /^([A-Za-z_$][\w$]*(?:\.[\w$]+)*)\(\)$/;
const CAMEL_CALL = /^([a-z]\w*[A-Z]\w*)\(/;

function identifierIn(token: string): string | undefined {
	if (CAMEL.test(token) || SCREAMING.test(token)) return token;
	return BARE_CALL.exec(token)?.[1] ?? CAMEL_CALL.exec(token)?.[1];
}

function namesIn(token: string): DocName[] {
	const identifier = identifierIn(token);
	return [
		...(identifier === undefined ? [] : [{ kind: 'identifier' as const, name: identifier }]),
		...[...token.matchAll(/data-testid="([^"]+)"/g)].map((match) => ({
			kind: 'testid' as const,
			name: match[1] ?? ''
		}))
	];
}

/** Names the doc puts in backticks, deduplicated, in order of appearance. */
export function agentsNames(text: string): DocName[] {
	const tokens = [...text.matchAll(/`([^`\n]+)`/g)].map((match) => match[1] ?? '');
	const names = tokens.flatMap(namesIn);
	const seen = new Set<string>();
	return names.filter(({ kind, name }) => {
		const key = `${kind}:${name}`;
		return seen.has(key) ? false : (seen.add(key), true);
	});
}

/** File paths named in backticks, deduplicated, with `#lib/` resolved to `src/lib/`. */
export function agentsPaths(text: string): string[] {
	const tokens = [...text.matchAll(/`([^`\n]+)`/g)].map((match) => match[1] ?? '');
	const paths = tokens
		.filter((token) => PATH_TOKEN.test(token))
		.map((token) => token.replace(/^#lib\//, 'src/lib/'));
	return [...new Set(paths)];
}
