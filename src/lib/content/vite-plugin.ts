import { selectReviewed } from '#lib/content/reviewed.ts';
import type { Content, ContentError } from '#lib/content/schema.ts';

export type LoadedContent = { errors: ContentError[]; content: Content };

export function contentFor(command: 'build' | 'serve', loaded: LoadedContent): Content {
	if (loaded.errors.length > 0) {
		const lines = loaded.errors.map((e) => `${e.file} (${e.path}): ${e.message}`);
		throw new Error(`Invalid content:\n${lines.join('\n')}`);
	}
	return command === 'build' ? selectReviewed(loaded.content) : loaded.content;
}
