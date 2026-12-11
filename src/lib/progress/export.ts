import { type ProgressExport, ProgressExportSchema } from '#lib/progress/schema.ts';

export type ParseResult = { ok: true; data: ProgressExport } | { ok: false; error: string };

export function parseExport(text: string): ParseResult {
	let json: unknown;
	try {
		json = JSON.parse(text);
	} catch {
		return { ok: false, error: 'The file is not valid JSON.' };
	}

	const parsed = ProgressExportSchema.safeParse(json);
	if (!parsed.success) {
		const [issue] = parsed.error.issues;
		return { ok: false, error: `${issue?.path.join('.') || 'file'}: ${issue?.message}` };
	}
	return { ok: true, data: parsed.data };
}
