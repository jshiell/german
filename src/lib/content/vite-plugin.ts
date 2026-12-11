import path from 'node:path';
import type { Plugin } from 'vite';
import { loadContentDir } from '#lib/content/load.ts';
import { selectReviewed } from '#lib/content/reviewed.ts';
import type { Content, ContentError } from '#lib/content/schema.ts';

const VIRTUAL_ID = 'virtual:content';
const RESOLVED_ID = `\0${VIRTUAL_ID}`;

export function createContentPlugin({ dir }: { dir: string }): Plugin {
	let command: 'build' | 'serve' = 'serve';
	return {
		name: 'german-content',
		configResolved(config) {
			command = config.command;
		},
		resolveId(id) {
			return id === VIRTUAL_ID ? RESOLVED_ID : undefined;
		},
		load(id) {
			if (id !== RESOLVED_ID) return undefined;
			const root = path.resolve(dir);
			this.addWatchFile(root);
			const content = contentFor(command, loadContentDir(root));
			return `export default ${JSON.stringify(content)};`;
		}
	};
}

export type LoadedContent = { errors: ContentError[]; content: Content };

export function contentFor(command: 'build' | 'serve', loaded: LoadedContent): Content {
	if (loaded.errors.length > 0) {
		const lines = loaded.errors.map((e) => `${e.file} (${e.path}): ${e.message}`);
		throw new Error(`Invalid content:\n${lines.join('\n')}`);
	}
	return command === 'build' ? selectReviewed(loaded.content) : loaded.content;
}
