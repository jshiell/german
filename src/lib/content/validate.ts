import type { Content, ContentError } from '#lib/content/schema.ts';
import { WordFileSchema } from '#lib/content/schema.ts';

export type ContentFile = { path: string; data: unknown };

export function validateContent(files: ContentFile[]): {
	errors: ContentError[];
	content: Content;
} {
	const errors: ContentError[] = [];
	const content: Content = { decks: [] };

	for (const file of files) {
		const parsed = WordFileSchema.safeParse(file.data);
		if (parsed.success) {
			content.decks.push(parsed.data);
		} else {
			for (const issue of parsed.error.issues) {
				errors.push({ file: file.path, path: issue.path.join('.'), message: issue.message });
			}
		}
	}

	return { errors, content };
}
