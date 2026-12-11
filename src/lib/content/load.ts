import fs from 'node:fs';
import path from 'node:path';
import type { Content, ContentError } from '#lib/content/schema.ts';
import type { ContentFile } from '#lib/content/validate.ts';
import { validateContent } from '#lib/content/validate.ts';

export function loadContentDir(dir: string): { errors: ContentError[]; content: Content } {
	if (!fs.existsSync(dir)) {
		return {
			errors: [{ file: dir, path: '', message: 'content directory not found' }],
			content: { decks: [], grammar: [], released: [] }
		};
	}

	const names = fs
		.readdirSync(dir, { recursive: true, encoding: 'utf8' })
		.filter((name) => name.endsWith('.json') && fs.statSync(path.join(dir, name)).isFile())
		.map((name) => name.split(path.sep).join('/'))
		.sort();

	const files: ContentFile[] = [];
	const readErrors: ContentError[] = [];
	for (const name of names) {
		try {
			files.push({ path: name, data: JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8')) });
		} catch (error) {
			readErrors.push({ file: name, path: '', message: `not valid JSON: ${String(error)}` });
		}
	}

	if (!names.includes('levels.json')) {
		readErrors.push({ file: 'levels.json', path: '', message: 'levels.json is required' });
	}

	const { errors, content } = validateContent(files);
	return { errors: [...readErrors, ...errors], content };
}
