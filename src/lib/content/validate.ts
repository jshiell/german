import type { Content, ContentError, Deck, GrammarPoint } from '#lib/content/schema.ts';
import { GrammarPointSchema, WordFileSchema } from '#lib/content/schema.ts';

export type ContentFile = { path: string; data: unknown };

type ParsedFile =
	| { path: string; kind: 'words'; deck: Deck }
	| { path: string; kind: 'grammar'; point: GrammarPoint };

export function validateContent(files: ContentFile[]): {
	errors: ContentError[];
	content: Content;
} {
	const errors: ContentError[] = [];
	const parsedFiles: ParsedFile[] = [];

	for (const file of files) {
		const parsed = parseFile(file);
		if (parsed.ok) parsedFiles.push(parsed.file);
		else errors.push(...parsed.errors);
	}

	const content: Content = { decks: [], grammar: [] };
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

	return { errors, content };
}

function parseFile(
	file: ContentFile
): { ok: true; file: ParsedFile } | { ok: false; errors: ContentError[] } {
	if (file.path.includes('/grammar/')) {
		const parsed = GrammarPointSchema.safeParse(file.data);
		return parsed.success
			? { ok: true, file: { path: file.path, kind: 'grammar', point: parsed.data } }
			: { ok: false, errors: toContentErrors(file.path, parsed.error.issues) };
	}
	const parsed = WordFileSchema.safeParse(file.data);
	return parsed.success
		? { ok: true, file: { path: file.path, kind: 'words', deck: parsed.data } }
		: { ok: false, errors: toContentErrors(file.path, parsed.error.issues) };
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
