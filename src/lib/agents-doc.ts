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

/** Names the agent docs may use that no source file holds, each with the reason. */
export const UNCHECKED_NAMES: string[] = [
	// A Playwright option the e2e specs deliberately do not use (the doc says so).
	'isMobile',
	// The CSS colour function `getComputedStyle` returns, not code of ours.
	'rgb'
];

export type DocName = { kind: 'identifier' | 'testid' | 'class' | 'attribute'; name: string };

const CAMEL = /^[A-Za-z_$]*[a-z][A-Z][\w$]*$/;
const SCREAMING = /^[A-Z][A-Z0-9]*(_[A-Z0-9]+)+$/;
const BARE_CALL = /^([A-Za-z_$][\w$]*(?:\.[\w$]+)*)\(\)$/;
const CAMEL_CALL = /^([a-z]\w*[A-Z]\w*)\(/;

function identifierIn(token: string): string | undefined {
	if (CAMEL.test(token) || SCREAMING.test(token)) return token;
	return BARE_CALL.exec(token)?.[1] ?? CAMEL_CALL.exec(token)?.[1];
}

const FILE_EXTENSION = /^\.(ts|svelte|json|md|toml|css)$/;

function selectorNamesIn(token: string): DocName[] {
	const attributeClasses = [...token.matchAll(/class="([^"]+)"/g)].flatMap((match) =>
		(match[1] ?? '').split(/\s+/)
	);
	const isSelector = token.startsWith('.') && !token.includes('(') && !FILE_EXTENSION.test(token);
	const selectorClasses = isSelector
		? [...token.matchAll(/\.([A-Za-z_][\w-]*)/g)].map((match) => match[1] ?? '')
		: [];
	const attributes = isSelector
		? [...token.matchAll(/\[([\w-]+)/g)].map((match) => match[1] ?? '')
		: [];
	return [
		...[...attributeClasses, ...selectorClasses].map((name) => ({ kind: 'class' as const, name })),
		...attributes.map((name) => ({ kind: 'attribute' as const, name }))
	];
}

function namesIn(token: string): DocName[] {
	const identifier = identifierIn(token);
	return [
		...(identifier === undefined ? [] : [{ kind: 'identifier' as const, name: identifier }]),
		...[...token.matchAll(/data-testid="([^"]+)"/g)].map((match) => ({
			kind: 'testid' as const,
			name: match[1] ?? ''
		})),
		...selectorNamesIn(token)
	];
}

export type Source = { path: string; text: string };

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function isInSource({ kind, name }: DocName, source: Source): boolean {
	switch (kind) {
		case 'identifier':
			return new RegExp(`(?<![\\w$])${escapeRegExp(name)}(?![\\w$])`).test(source.text);
		case 'testid':
			return source.text.includes(`data-testid="${name}"`);
		case 'class':
			return (
				source.path.endsWith('.css') &&
				new RegExp(`\\.${escapeRegExp(name)}(?![\\w-])`).test(source.text)
			);
		case 'attribute':
			return source.text.includes(name);
	}
}

/** Names no source holds, apart from those on the allowlist. */
export function unresolvedNames(names: DocName[], sources: Source[], allowed: string[]): DocName[] {
	return names.filter(
		(name) => !allowed.includes(name.name) && !sources.some((source) => isInSource(name, source))
	);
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

/** Docs the text does not name by their full path in backticks, so nothing points at them. */
export function unreferencedDocs(agentsText: string, docPaths: string[]): string[] {
	const named = agentsPaths(agentsText);
	return docPaths.filter((path) => !named.includes(path));
}
