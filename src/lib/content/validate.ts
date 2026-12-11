import type { Content, ContentError } from '#lib/content/schema.ts';
import { GrammarPointSchema, WordFileSchema } from '#lib/content/schema.ts';

export type ContentFile = { path: string; data: unknown };

export function validateContent(files: ContentFile[]): {
	errors: ContentError[];
	content: Content;
} {
	const errors: ContentError[] = [];
	const content: Content = { decks: [], grammar: [] };

	for (const file of files) {
		if (file.path.includes('/grammar/')) {
			const parsed = GrammarPointSchema.safeParse(file.data);
			if (parsed.success) content.grammar.push(parsed.data);
			else errors.push(...toContentErrors(file.path, parsed.error.issues));
		} else {
			const parsed = WordFileSchema.safeParse(file.data);
			if (parsed.success) content.decks.push(parsed.data);
			else errors.push(...toContentErrors(file.path, parsed.error.issues));
		}
	}

	return { errors, content };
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
