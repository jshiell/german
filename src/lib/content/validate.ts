import type {
	Content,
	ContentError,
	ContentOrder,
	Deck,
	GlossaryEntry,
	GrammarPoint,
	Level
} from '#lib/content/schema.ts';
import {
	GlossaryFileSchema,
	GrammarPointSchema,
	LevelsFileSchema,
	WordFileSchema
} from '#lib/content/schema.ts';

export type ContentFile = { path: string; data: unknown };

type ParsedFile =
	| { path: string; kind: 'words'; deck: Deck }
	| { path: string; kind: 'grammar'; point: GrammarPoint }
	| { path: string; kind: 'glossary'; level: Level; entries: GlossaryEntry[] };

export function validateContent(files: ContentFile[]): {
	errors: ContentError[];
	content: Content;
	/** `undefined` when levels.json is missing or invalid. */
	order: ContentOrder | undefined;
	glossed: Level[];
} {
	const errors: ContentError[] = [];
	const parsedFiles: ParsedFile[] = [];
	const released: Level[] = [];
	const glossed: Level[] = [];
	let order: ContentOrder | undefined;

	for (const file of files) {
		if (file.path === LEVELS_PATH) {
			const parsed = LevelsFileSchema.safeParse(file.data);
			if (parsed.success) {
				released.push(...parsed.data.released);
				glossed.push(...(parsed.data.glossed ?? []));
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

	const glossary: GlossaryEntry[] = [];
	const firstFileByForm = new Map<string, string>();

	for (const file of parsedFiles) {
		if (file.kind === 'glossary') {
			errors.push(...addGlossary(file, glossary, firstFileByForm));
			continue;
		}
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
	if (glossary.length > 0) content.glossary = glossary;
	return { errors, content, order, glossed };
}

/** Adds the file's entries to `glossary`, reporting a form that is already there. */
function addGlossary(
	file: { path: string; entries: GlossaryEntry[] },
	glossary: GlossaryEntry[],
	firstFileByForm: Map<string, string>
): ContentError[] {
	return file.entries.flatMap((entry, i) => {
		const first = firstFileByForm.get(entry.form);
		if (first === undefined) {
			firstFileByForm.set(entry.form, file.path);
			glossary.push(entry);
			return [];
		}
		const message = `form "${entry.form}" is already in ${first}`;
		return [{ file: file.path, path: `entries.${i}.form`, message }];
	});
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
	if (file.kind === 'glossary') return file.level;
	return file.kind === 'words' ? file.deck.level : file.point.level;
}

function unreviewedIn(file: ParsedFile): ContentError[] {
	// The build drops unreviewed glossary entries and grammar items, so they may wait in a released
	// level. A point left with no item would vanish from the build, so it needs a reviewed one.
	if (file.kind === 'glossary') return [];
	const error = (path: string, problem: string): ContentError => ({
		file: file.path,
		path,
		message: `${levelOf(file)} is released but ${problem}`
	});
	const unreviewed = (path: string) => error(path, 'this is not reviewed');
	if (file.kind === 'words') {
		return file.deck.words.flatMap((word, i) =>
			word.reviewed ? [] : [unreviewed(`words.${i}.reviewed`)]
		);
	}
	return [
		...(file.point.reviewed ? [] : [unreviewed('reviewed')]),
		...(file.point.items.some((item) => item.reviewed)
			? []
			: [error('items', 'this point has no reviewed item')])
	];
}

const LEVELS_PATH = 'levels.json';
const CONTENT_PATH = /^([a-z0-9]+)\/(words|grammar)\/([^/]+)\.json$/;
const GLOSSARY_PATH = /^([a-z0-9]+)\/glossary\.json$/;

type ParseResult = { ok: true; file: ParsedFile } | { ok: false; errors: ContentError[] };

function parseGlossary(file: ContentFile, directory: string): ParseResult {
	const parsed = GlossaryFileSchema.safeParse(file.data);
	if (!parsed.success)
		return { ok: false, errors: toContentErrors(file.path, parsed.error.issues) };
	const { level, entries } = parsed.data;
	if (level.toLowerCase() !== directory) {
		return fail(file.path, 'level', `level ${level} does not match directory ${directory}`);
	}
	return { ok: true, file: { path: file.path, kind: 'glossary', level, entries } };
}

function parseFile(file: ContentFile): ParseResult {
	const glossary = GLOSSARY_PATH.exec(file.path);
	if (glossary) return parseGlossary(file, glossary[1] ?? '');
	const match = CONTENT_PATH.exec(file.path);
	if (!match) {
		return fail(
			file.path,
			'',
			'expected <level>/words|grammar/<name>.json or <level>/glossary.json'
		);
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

function idsIn(file: Exclude<ParsedFile, { kind: 'glossary' }>): { id: string; path: string }[] {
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
