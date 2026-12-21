import type {
	Content,
	ContentError,
	ContentOrder,
	Deck,
	GrammarPoint,
	Level
} from '#lib/content/schema.ts';
import { GrammarPointSchema, LevelsFileSchema, WordFileSchema } from '#lib/content/schema.ts';

export type ContentFile = { path: string; data: unknown };

type ParsedFile =
	| { path: string; kind: 'words'; deck: Deck }
	| { path: string; kind: 'grammar'; point: GrammarPoint };

export function validateContent(files: ContentFile[]): {
	errors: ContentError[];
	content: Content;
	/** `undefined` when levels.json is missing or invalid. */
	order: ContentOrder | undefined;
} {
	const errors: ContentError[] = [];
	const parsedFiles: ParsedFile[] = [];
	const released: Level[] = [];
	let order: ContentOrder | undefined;

	for (const file of files) {
		if (file.path === LEVELS_PATH) {
			const parsed = LevelsFileSchema.safeParse(file.data);
			if (parsed.success) {
				released.push(...parsed.data.released);
				order = parsed.data.order ?? {};
			} else errors.push(...toContentErrors(file.path, parsed.error.issues));
			continue;
		}
		const parsed = parseFile(file);
		if (parsed.ok) parsedFiles.push(parsed.file);
		else errors.push(...parsed.errors);
	}

	for (const file of parsedFiles) {
		if (released.includes(levelOf(file))) errors.push(...unreviewedIn(file));
	}

	const content: Content = { decks: [], grammar: [], released };
	const firstFileById = new Map<string, string>();

	for (const file of parsedFiles) {
		const duplicates = idsIn(file).flatMap(({ id, path }) => {
			const first = firstFileById.get(id);
			if (first === undefined) {
				firstFileById.set(id, file.path);
				return [];
			}
			return [{ file: file.path, path, message: `id "${id}" is already used in ${first}` }];
		});

		if (duplicates.length > 0) errors.push(...duplicates);
		else if (file.kind === 'words') content.decks.push(file.deck);
		else content.grammar.push(file.point);
	}

	const listed = order ?? {};
	errors.push(...orderErrors(listed, new Set(files.map((file) => file.path))));

	content.decks = sortedByOrder(
		content.decks,
		(deck) => listed[deck.level]?.decks,
		(deck) => deck.topic
	);
	content.grammar = sortedByOrder(
		content.grammar,
		(point) => listed[point.level]?.points,
		(point) => point.id
	);
	return { errors, content, order };
}

/**
 * A listed name needs an input file (checking inputs keeps a broken deck from erroring twice)
 * and may be listed only once.
 */
function orderErrors(order: ContentOrder, inputPaths: Set<string>): ContentError[] {
	const kinds = [
		{ key: 'decks', dir: 'words' },
		{ key: 'points', dir: 'grammar' }
	] as const;

	return Object.entries(order).flatMap(([level, lists]) =>
		kinds.flatMap(({ key, dir }) => {
			const names = lists[key] ?? [];
			const error = (i: number, message: string) => ({
				file: LEVELS_PATH,
				path: `order.${level}.${key}.${i}`,
				message
			});

			return names.flatMap((name, i) => {
				if (names.indexOf(name) < i) return [error(i, `"${name}" is listed twice`)];
				if (!inputPaths.has(`${level.toLowerCase()}/${dir}/${name}.json`))
					return [error(i, `no file for "${name}"`)];
				return [];
			});
		})
	);
}

/** Stable: listed names first in list order, the rest keep their input order. */
function sortedByOrder<T extends { level: Level }>(
	items: T[],
	listFor: (item: T) => string[] | undefined,
	nameOf: (item: T) => string
): T[] {
	const rank = (item: T) => {
		const position = listFor(item)?.indexOf(nameOf(item)) ?? -1;
		return position === -1 ? Infinity : position;
	};
	return [...items].sort((a, b) => (rank(a) === rank(b) ? 0 : rank(a) < rank(b) ? -1 : 1));
}

function levelOf(file: ParsedFile): Level {
	return file.kind === 'words' ? file.deck.level : file.point.level;
}

function unreviewedIn(file: ParsedFile): ContentError[] {
	const unreviewed = (path: string): ContentError => ({
		file: file.path,
		path,
		message: `${levelOf(file)} is released but this is not reviewed`
	});
	if (file.kind === 'words') {
		return file.deck.words.flatMap((word, i) =>
			word.reviewed ? [] : [unreviewed(`words.${i}.reviewed`)]
		);
	}
	return [
		...(file.point.reviewed ? [] : [unreviewed('reviewed')]),
		...file.point.items.flatMap((item, i) =>
			item.reviewed ? [] : [unreviewed(`items.${i}.reviewed`)]
		)
	];
}

const LEVELS_PATH = 'levels.json';
const CONTENT_PATH = /^([a-z0-9]+)\/(words|grammar)\/([^/]+)\.json$/;

type ParseResult = { ok: true; file: ParsedFile } | { ok: false; errors: ContentError[] };

function parseFile(file: ContentFile): ParseResult {
	const match = CONTENT_PATH.exec(file.path);
	if (!match) {
		return fail(file.path, '', 'expected <level>/words|grammar/<name>.json');
	}
	const [, directory = '', kind = '', name = ''] = match;

	if (kind === 'grammar') {
		const parsed = GrammarPointSchema.safeParse(file.data);
		if (!parsed.success)
			return { ok: false, errors: toContentErrors(file.path, parsed.error.issues) };
		const point = parsed.data;
		if (point.level.toLowerCase() !== directory) {
			return fail(file.path, 'level', `level ${point.level} does not match directory ${directory}`);
		}
		if (point.id !== name) return fail(file.path, 'id', `id "${point.id}" does not match filename`);
		return { ok: true, file: { path: file.path, kind: 'grammar', point } };
	}

	const parsed = WordFileSchema.safeParse(file.data);
	if (!parsed.success)
		return { ok: false, errors: toContentErrors(file.path, parsed.error.issues) };
	const deck = parsed.data;
	if (deck.level.toLowerCase() !== directory) {
		return fail(file.path, 'level', `level ${deck.level} does not match directory ${directory}`);
	}
	if (deck.topic !== name) {
		return fail(file.path, 'topic', `topic "${deck.topic}" does not match filename`);
	}
	return { ok: true, file: { path: file.path, kind: 'words', deck } };
}

function fail(file: string, path: string, message: string): ParseResult {
	return { ok: false, errors: [{ file, path, message }] };
}

function idsIn(file: ParsedFile): { id: string; path: string }[] {
	if (file.kind === 'words') {
		return file.deck.words.map((word, i) => ({ id: word.id, path: `words.${i}.id` }));
	}
	return [
		{ id: file.point.id, path: 'id' },
		...file.point.items.map((item, i) => ({ id: item.id, path: `items.${i}.id` }))
	];
}

function toContentErrors(
	file: string,
	issues: { path: PropertyKey[]; message: string }[]
): ContentError[] {
	return issues.map((issue) => ({
		file,
		path: issue.path.map(String).join('.'),
		message: issue.message
	}));
}
